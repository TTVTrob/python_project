import { useState } from "react";
import { ImageUpload } from "@/components/ImageUpload";
import { DrawingBoard } from "@/components/DrawingBoard";
import { Button } from "@/components/ui/button";
import { Sparkles, Palette } from "lucide-react";

const Index = () => {
  const [showDrawingBoard, setShowDrawingBoard] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<File | null>(null);

  const handleImageSelect = (file: File) => {
    setUploadedImage(file);
    // This would send to backend in the future
    console.log("Image selected for backend:", file);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted to-background">
      {/* Header */}
      <header className="p-6 md:p-8">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-3">
          <Sparkles className="w-8 h-8 text-primary animate-pulse" />
          <h1 className="text-5xl md:text-6xl font-black bg-gradient-to-r from-primary via-secondary to-accent bg-clip-text text-transparent">
            BEUTIFY
          </h1>
          <Sparkles className="w-8 h-8 text-secondary animate-pulse" />
        </div>
        <p className="text-center text-xl md:text-2xl text-muted-foreground font-medium mt-2">
          ~ create ur image ~
        </p>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 pb-12">
        <div className="grid md:grid-cols-2 gap-8">
          {/* Left Panel - Upload */}
          <div className="space-y-4">
            <div className="relative">
              <div className="absolute -top-3 -left-3 w-full h-full bg-secondary/30 rounded-3xl -z-10" />
              <div className="h-[500px] bg-gradient-to-br from-accent/20 to-accent/10 rounded-3xl p-1">
                <div className="h-full bg-card rounded-3xl p-6">
                  <ImageUpload onImageSelect={handleImageSelect} />
                </div>
              </div>
            </div>
          </div>

          {/* Right Panel - Drawing */}
          <div className="space-y-4">
            <div className="relative">
              <div className="absolute -top-3 -right-3 w-full h-full bg-primary/30 rounded-3xl -z-10" />
              <div className="h-[500px] bg-gradient-to-br from-secondary/20 to-primary/10 rounded-3xl p-1">
                <div className="h-full bg-card rounded-3xl p-6 flex flex-col items-center justify-center gap-6">
                  <div className="p-8 rounded-full bg-gradient-to-br from-secondary to-primary animate-pulse">
                    <Palette className="w-16 h-16 text-white" />
                  </div>
                  <div className="text-center space-y-3">
                    <h3 className="text-3xl font-bold text-foreground">
                      Crand Image
                    </h3>
                    <p className="text-muted-foreground">
                      Open the drawing board to create your masterpiece
                    </p>
                  </div>
                  <Button
                    onClick={() => setShowDrawingBoard(true)}
                    size="lg"
                    className="bg-gradient-to-r from-primary to-secondary text-white font-bold text-lg px-8 py-6 rounded-2xl hover:shadow-lg transition-all hover:scale-105"
                  >
                    Open Drawing Board
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Info Section */}
        <div className="mt-12 text-center space-y-4">
          <div className="inline-block px-6 py-3 bg-muted rounded-full">
            <p className="text-muted-foreground">
              Upload an image or create a drawing to prepare inputs for your backend processing
            </p>
          </div>
        </div>
      </main>

      {/* Drawing Board Modal */}
      {showDrawingBoard && (
        <DrawingBoard onClose={() => setShowDrawingBoard(false)} />
      )}
    </div>
  );
};

export default Index;
