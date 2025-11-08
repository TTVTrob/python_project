import { useEffect, useRef, useState } from "react";
import { Canvas as FabricCanvas, PencilBrush } from "fabric";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { X, Eraser, Download, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface DrawingBoardProps {
  onClose: () => void;
}

const COLORS = [
  "#FF6B9D", // Pink
  "#FFD93D", // Yellow
  "#6BCF7F", // Green
  "#4ECDC4", // Cyan
  "#95E1D3", // Mint
  "#FF8C42", // Orange
  "#A8E6CF", // Light green
  "#FFB6C1", // Light pink
  "#87CEEB", // Sky blue
  "#000000", // Black
  "#FFFFFF", // White
];

export const DrawingBoard = ({ onClose }: DrawingBoardProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fabricCanvas, setFabricCanvas] = useState<FabricCanvas | null>(null);
  const [activeColor, setActiveColor] = useState(COLORS[0]);
  const [brushSize, setBrushSize] = useState([5]);
  const [isEraser, setIsEraser] = useState(false);

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new FabricCanvas(canvasRef.current, {
      width: 800,
      height: 600,
      backgroundColor: "#ffffff",
      isDrawingMode: true,
    });

    const brush = new PencilBrush(canvas);
    brush.color = activeColor;
    brush.width = brushSize[0];
    canvas.freeDrawingBrush = brush;

    setFabricCanvas(canvas);
    toast.success("Drawing board ready!");

    return () => {
      canvas.dispose();
    };
  }, []);

  useEffect(() => {
    if (!fabricCanvas) return;

    const brush = fabricCanvas.freeDrawingBrush as PencilBrush;
    if (isEraser) {
      brush.color = "#ffffff";
    } else {
      brush.color = activeColor;
    }
    brush.width = brushSize[0];
  }, [activeColor, brushSize, isEraser, fabricCanvas]);

  const handleClear = () => {
    if (!fabricCanvas) return;
    fabricCanvas.clear();
    fabricCanvas.backgroundColor = "#ffffff";
    fabricCanvas.renderAll();
    toast("Canvas cleared!");
  };

  const handleDownload = () => {
    if (!fabricCanvas) return;
    const dataURL = fabricCanvas.toDataURL({
      format: "png",
      quality: 1,
      multiplier: 1,
    });
    const link = document.createElement("a");
    link.download = `beutify-drawing-${Date.now()}.png`;
    link.href = dataURL;
    link.click();
    toast.success("Drawing downloaded!");
  };

  const handleExportForBackend = () => {
    if (!fabricCanvas) return;
    const dataURL = fabricCanvas.toDataURL({
      format: "png",
      quality: 1,
      multiplier: 1,
    });
    // This would send to backend in the future
    console.log("Exporting to backend:", dataURL);
    toast.success("Drawing ready for backend processing!");
  };

  return (
    <div className="fixed inset-0 bg-background/95 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-card rounded-3xl shadow-2xl max-w-6xl w-full p-6 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-3xl font-bold bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
            Drawing Board
          </h2>
          <Button
            onClick={onClose}
            size="icon"
            variant="ghost"
            className="rounded-full"
          >
            <X className="w-6 h-6" />
          </Button>
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-4 p-4 bg-muted rounded-2xl">
          {/* Color Palette */}
          <div className="flex gap-2">
            {COLORS.map((color) => (
              <button
                key={color}
                onClick={() => {
                  setActiveColor(color);
                  setIsEraser(false);
                }}
                className={`
                  w-10 h-10 rounded-full border-4 transition-all
                  ${activeColor === color && !isEraser
                    ? "border-foreground scale-110" 
                    : "border-transparent hover:scale-105"
                  }
                `}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>

          <div className="h-8 w-px bg-border" />

          {/* Eraser */}
          <Button
            onClick={() => setIsEraser(!isEraser)}
            variant={isEraser ? "default" : "outline"}
            size="icon"
            className="rounded-xl"
          >
            <Eraser className="w-5 h-5" />
          </Button>

          {/* Brush Size */}
          <div className="flex items-center gap-3 flex-1 min-w-[200px]">
            <span className="text-sm font-medium whitespace-nowrap">Size:</span>
            <Slider
              value={brushSize}
              onValueChange={setBrushSize}
              min={1}
              max={50}
              step={1}
              className="flex-1"
            />
            <span className="text-sm font-medium w-8">{brushSize[0]}</span>
          </div>

          <div className="h-8 w-px bg-border" />

          {/* Actions */}
          <Button
            onClick={handleClear}
            variant="outline"
            size="icon"
            className="rounded-xl"
          >
            <Trash2 className="w-5 h-5" />
          </Button>
          <Button
            onClick={handleDownload}
            variant="outline"
            size="icon"
            className="rounded-xl"
          >
            <Download className="w-5 h-5" />
          </Button>
        </div>

        {/* Canvas */}
        <div className="flex justify-center p-4 bg-muted rounded-2xl">
          <canvas
            ref={canvasRef}
            className="border-4 border-border rounded-xl shadow-lg bg-white"
          />
        </div>

        {/* Export Button */}
        <Button
          onClick={handleExportForBackend}
          className="w-full bg-gradient-to-r from-primary via-secondary to-accent text-white font-bold text-lg py-6 rounded-2xl hover:shadow-lg transition-all"
        >
          Use This Drawing
        </Button>
      </div>
    </div>
  );
};
