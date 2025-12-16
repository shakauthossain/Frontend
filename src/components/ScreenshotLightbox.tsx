import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VisuallyHidden } from "@/components/ui/visually-hidden";

interface ScreenshotLightboxProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  imageUrl: string;
  title: string;
}

export function ScreenshotLightbox({
  open,
  onOpenChange,
  imageUrl,
  title,
}: ScreenshotLightboxProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl p-0 overflow-hidden">
        <VisuallyHidden>
          <DialogTitle>{title}</DialogTitle>
        </VisuallyHidden>
        <div className="relative">
          <div className="absolute top-4 right-4 z-10">
            <Button
              variant="secondary"
              size="icon"
              onClick={() => onOpenChange(false)}
              className="rounded-full bg-background/80 backdrop-blur-sm"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
          <div className="p-2">
            <img
              src={imageUrl}
              alt={title}
              className="w-full h-auto max-h-[85vh] object-contain"
            />
          </div>
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-background/90 to-transparent p-4">
            <p className="text-sm font-medium text-center">{title}</p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
