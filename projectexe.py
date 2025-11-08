import cv2
import numpy as np
import matplotlib.pyplot as plt

def remove_background_noise(image_path):
   """
   Loads an image, removes noise using Median Blur, and removes the background
   using GrabCut algorithm.

   Args:
       image_path (str): The path to the input image file.

   Returns:
       tuple: A tuple containing:
           - original_image: The original image (BGR).
           - denoised_image: The image after noise removal (BGR).
           - foreground_image: The image with background removed (BGRA).
           Returns None for all if the image cannot be loaded.
   """
   # 1. Load the image
   original_image = cv2.imread(image_path)
   if original_image is None:
       print(f"Error: Could not load image from {image_path}")
       return None, None, None

   # 2. Stronger Noise Removal (Non-local Means) + bilateral to preserve edges
   # fastNlMeansDenoisingColored parameters can be tuned (h, hColor)
   denoised_image = cv2.fastNlMeansDenoisingColored(original_image, None, h=10, hColor=10, templateWindowSize=7, searchWindowSize=21)
   # Apply a bilateral filter to further smooth while preserving edges
   denoised_edge_preserved = cv2.bilateralFilter(denoised_image, d=9, sigmaColor=75, sigmaSpace=75)

   # 3. Fruit-focused segmentation
   # We want to keep the main object (fruit) and remove everything else.
   # Strategy: use a saliency map when available to find a prominent object,
   # fall back to largest contour from edges; fill the contour so plain-color
   # interiors aren't removed. Then composite over white background.
   mask_clean = _segment_fruit_mask(denoised_edge_preserved)

   # Feather mask for smooth edges
   feather_amount = 15
   if feather_amount % 2 == 0:
       feather_amount += 1
   mask_float = mask_clean.astype(np.float32)
   mask_blurred = cv2.GaussianBlur(mask_float, (feather_amount, feather_amount), 0)
   alpha_channel = (mask_blurred * 255).clip(0, 255).astype('uint8')

   # Foreground only (keeps interior colors intact because we use filled contour)
   foreground_only = denoised_edge_preserved * mask_clean[:, :, np.newaxis]

   # Composite on white background
   white_bg = np.ones_like(denoised_edge_preserved, dtype=np.uint8) * 255
   composite_white = (denoised_edge_preserved * mask_blurred[:, :, np.newaxis] + white_bg * (1.0 - mask_blurred[:, :, np.newaxis])).astype(np.uint8)

   # Merge channels with the smooth alpha to create an RGBA if needed
   b, g, r = cv2.split(foreground_only)
   foreground_image = cv2.merge((b, g, r, alpha_channel))

   # Return original, denoised, RGBA foreground and composite on white
   return original_image, denoised_edge_preserved, foreground_image, composite_white


def _segment_fruit_mask(img: np.ndarray) -> np.ndarray:
   """Segment the main fruit-like object and return a binary mask (0/1).

   - Uses spectral residual saliency if OpenCV saliency is available.
   - Falls back to edge-contour largest-area approach.
   - Fills the chosen contour so uniform interiors are preserved.
   """
   h, w = img.shape[:2]

   # 1) Try saliency map
   try:
       saliency = cv2.saliency.StaticSaliencySpectralResidual_create()
       (success, salMap) = saliency.computeSaliency(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY))
       if success:
           sal = (salMap * 255).astype('uint8')
           _, thresh = cv2.threshold(sal, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)
           mask = (thresh > 0).astype('uint8')
       else:
           mask = np.zeros((h, w), np.uint8)
   except Exception:
       mask = np.zeros((h, w), np.uint8)

   # 2) Find contours on mask (if saliency produced something useful)
   contours = []
   if mask.sum() > 10:
       contours, _ = cv2.findContours(mask.copy(), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

   # 3) If saliency didn't work well, fallback to edge-based contours
   if not contours:
       gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
       blurred = cv2.GaussianBlur(gray, (5, 5), 0)
       edges = cv2.Canny(blurred, 50, 150)
       # dilate edges to close gaps
       kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
       edges = cv2.dilate(edges, kernel, iterations=2)
       contours, _ = cv2.findContours(edges, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)

   # 4) Choose largest reasonable contour
   mask_seed = np.zeros((h, w), np.uint8)
   if contours:
       contours = sorted(contours, key=cv2.contourArea, reverse=True)
       for cnt in contours:
           area = cv2.contourArea(cnt)
           if area > 0.005 * h * w:  # ignore tiny contours
               # draw filled contour as seed (this preserves plain interiors)
               cv2.drawContours(mask_seed, [cnt], -1, 1, thickness=-1)
               break

   # 5) If still empty, use centered ellipse as fallback
   if mask_seed.sum() == 0:
       cy, cx = h // 2, w // 2
       axis_y, axis_x = int(h * 0.25), int(w * 0.25)
       cv2.ellipse(mask_seed, (cx, cy), (axis_x, axis_y), 0, 0, 360, 1, -1)

   # 6) Morphological cleanup: close small holes but keep interior
   kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))
   mask_closed = cv2.morphologyEx(mask_seed, cv2.MORPH_CLOSE, kernel, iterations=2)

   # 7) Fill holes inside the contour (ensure plain-color areas kept)
   mask_filled = mask_closed.copy().astype('uint8')
   contours2, _ = cv2.findContours(mask_filled, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
   mask_final = np.zeros_like(mask_filled)
   for cnt in contours2:
       cv2.drawContours(mask_final, [cnt], -1, 1, thickness=-1)

   return mask_final.astype('uint8')

# --- How to use ---
if __name__ == "__main__":
    # Replace 'your_image.jpg' with the actual path to your image
    image_file = 'apple.webp'

    # Placeholder: Create a dummy image if the provided image doesn't exist
    try:
        img_check = cv2.imread(image_file)
        if img_check is None:
            raise FileNotFoundError
    except (FileNotFoundError, Exception):
        print(f"'{image_file}' not found or invalid. Creating a dummy image for demonstration.")
        dummy_img = np.zeros((300, 400, 3), dtype=np.uint8)
        dummy_img[:, :] = (255, 100, 100)  # Light blue background
        cv2.circle(dummy_img, (200, 150), 80, (50, 50, 200), -1)  # Reddish circle
        # Add some noise
        noise = np.random.randint(0, 50, (300, 400, 3), dtype=np.uint8)
        dummy_img = cv2.add(dummy_img, noise)
        image_file = 'test.webp'
        cv2.imwrite(image_file, dummy_img)
        print(f"Saved dummy image as '{image_file}'. Please replace with your actual image path.")

    original, denoised, foreground, composite_white = remove_background_noise(image_file)

    if original is not None and denoised is not None and foreground is not None:
        # OpenCV loads images in BGR, Matplotlib expects RGB
        original_rgb = cv2.cvtColor(original, cv2.COLOR_BGR2RGB)
        denoised_rgb = cv2.cvtColor(denoised, cv2.COLOR_BGR2RGB)
        # Foreground is BGRA, need to convert to RGBA for Matplotlib
        foreground_rgba = cv2.cvtColor(foreground, cv2.COLOR_BGRA2RGBA)
        # Composite on white (BGR -> RGB)
        composite_white_rgb = cv2.cvtColor(composite_white, cv2.COLOR_BGR2RGB)

        # Display the results using Matplotlib
        plt.figure(figsize=(15, 5))

        plt.subplot(1, 3, 1)
        plt.imshow(original_rgb)
        plt.title('Original Image')
        plt.axis('off')

        plt.subplot(1, 3, 2)
        plt.imshow(denoised_rgb)
        plt.title('Denoised (Median Blur)')
        plt.axis('off')

        plt.subplot(1, 3, 3)
        plt.imshow(composite_white_rgb)
        plt.title('Fruit on white background')
        plt.axis('off')

        plt.tight_layout()
        plt.show()
    else:
        print("Processing failed; one or more outputs are None.")

