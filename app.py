import cv2
import numpy as np
from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
import os
import uuid
from typing import List

# Create FastAPI app
app = FastAPI()

# Add CORS middleware with more specific configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:8080",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:8080",
        "http://localhost:3000"
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["Content-Type", "Content-Length"],
)

# Create output directory
OUTPUT_DIR = "output"
os.makedirs(OUTPUT_DIR, exist_ok=True)

def remove_background_noise(image_path):
    """
    Loads an image, removes noise using Median Blur, and removes the background
    using GrabCut algorithm.
    """
    # 1. Load the image
    original_image = cv2.imread(image_path)
    if original_image is None:
        print(f"Error: Could not load image from {image_path}")
        return None, None, None

    # 2. Stronger Noise Removal (Non-local Means) + bilateral to preserve edges
    denoised_image = cv2.fastNlMeansDenoisingColored(original_image, None, h=10, hColor=10, templateWindowSize=7, searchWindowSize=21)
    denoised_edge_preserved = cv2.bilateralFilter(denoised_image, d=9, sigmaColor=75, sigmaSpace=75)

    # 3. Background Removal (GrabCut) with mask refinement
    mask = np.zeros(denoised_edge_preserved.shape[:2], np.uint8)
    bgdModel = np.zeros((1, 65), np.float64)
    fgdModel = np.zeros((1, 65), np.float64)

    height, width = denoised_edge_preserved.shape[:2]
    rect_margin = int(min(height, width) * 0.1)
    rect = (rect_margin, rect_margin, width - 2*rect_margin, height - 2*rect_margin)

    try:
        cv2.grabCut(denoised_edge_preserved, mask, rect, bgdModel, fgdModel, 7, cv2.GC_INIT_WITH_RECT)
    except Exception as e:
        print(f"Error during GrabCut: {e}")
        mask[:,:] = cv2.GC_PR_BGD
        mask[rect[1]:rect[1]+rect[3], rect[0]:rect[0]+rect[2]] = cv2.GC_PR_FGD

    mask_binary = np.where((mask == cv2.GC_BGD) | (mask == cv2.GC_PR_BGD), 0, 1).astype('uint8')

    # Morphological cleanup
    kernel = np.ones((3, 3), np.uint8)
    mask_clean = cv2.morphologyEx(mask_binary, cv2.MORPH_OPEN, kernel, iterations=1)
    mask_clean = cv2.morphologyEx(mask_clean, cv2.MORPH_CLOSE, kernel, iterations=1)

    # Feather the mask
    feather_amount = 15
    if feather_amount % 2 == 0:
        feather_amount += 1
    mask_float = mask_clean.astype(np.float32)
    mask_blurred = cv2.GaussianBlur(mask_float, (feather_amount, feather_amount), 0)
    alpha_channel = (mask_blurred * 255).clip(0, 255).astype('uint8')

    # Create foreground image
    foreground_only = denoised_edge_preserved * mask_clean[:, :, np.newaxis]
    b, g, r = cv2.split(foreground_only)
    foreground_image = cv2.merge((b, g, r, alpha_channel))

    return original_image, denoised_edge_preserved, foreground_image

def save_cv2_image(image: np.ndarray, filename: str, is_bgra: bool = False) -> str:
    """Save an OpenCV image to disk and return its path."""
    save_path = os.path.join(OUTPUT_DIR, filename)
    if is_bgra:
        # For BGRA images (with alpha), save as PNG to preserve transparency
        cv2.imwrite(save_path, image, [cv2.IMWRITE_PNG_COMPRESSION, 9])
    else:
        # For BGR images, save as JPEG
        cv2.imwrite(save_path, image, [cv2.IMWRITE_JPEG_QUALITY, 90])
    return save_path

@app.post("/api/process-image/")
async def process_image(file: UploadFile = File(...)) -> dict:
    """
    Process an uploaded image and return paths to the processed versions.
    """
    # Generate a unique ID for this processing request
    process_id = str(uuid.uuid4())
    
    # Save uploaded file
    temp_path = os.path.join(OUTPUT_DIR, f"temp_{process_id}.jpg")
    with open(temp_path, "wb") as buffer:
        content = await file.read()
        buffer.write(content)
    
    # Process the image
    original, denoised, foreground = remove_background_noise(temp_path)
    
    if original is None or denoised is None or foreground is None:
        os.remove(temp_path)
        return {"error": "Image processing failed"}
    
    # Save processed images
    original_path = save_cv2_image(original, f"original_{process_id}.jpg")
    denoised_path = save_cv2_image(denoised, f"denoised_{process_id}.jpg")
    foreground_path = save_cv2_image(foreground, f"foreground_{process_id}.png", is_bgra=True)
    
    # Clean up temporary file
    os.remove(temp_path)
    
    return {
        "original": f"/api/images/original_{process_id}.jpg",
        "denoised": f"/api/images/denoised_{process_id}.jpg",
        "foreground": f"/api/images/foreground_{process_id}.png"
    }

@app.get("/api/images/{filename}")
async def get_image(filename: str):
    """Serve processed images with proper content type."""
    image_path = os.path.join(OUTPUT_DIR, filename)
    if not os.path.exists(image_path):
        return {"error": "Image not found"}
    
    # Determine content type based on file extension
    content_type = None
    if filename.lower().endswith('.png'):
        content_type = 'image/png'
    elif filename.lower().endswith(('.jpg', '.jpeg')):
        content_type = 'image/jpeg'
    else:
        return {"error": "Unsupported image format"}

    return FileResponse(
        image_path,
        media_type=content_type,
        filename=filename
    )

# Run the server
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8001)  # Changed port to 8001