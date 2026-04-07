import { useState, useRef, useCallback, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Upload, ZoomIn, ZoomOut, SkipForward, Check, RotateCcw, Image as ImageIcon } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface PropertyPhotoUploadProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (photoDataUrl: string | null, preOpenedWindow?: Window | null) => void;
  onSkip: (preOpenedWindow?: Window | null) => void;
  entityId: string;
  userId: string;
  existingPhotoPath?: string | null;
  /** When true, pre-opens a browser window synchronously to avoid popup blockers */
  preOpenWindow?: boolean;
}

const ASPECT_RATIO = 16 / 9;
const OUTPUT_WIDTH = 1200;
const OUTPUT_HEIGHT = Math.round(OUTPUT_WIDTH / ASPECT_RATIO);

export const PropertyPhotoUpload = ({
  open,
  onClose,
  onConfirm,
  onSkip,
  entityId,
  userId,
  existingPhotoPath,
  preOpenWindow = false,
}: PropertyPhotoUploadProps) => {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [step, setStep] = useState<'upload' | 'crop'>('upload');
  const [isLoading, setIsLoading] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load existing photo if available
  useEffect(() => {
    if (open && existingPhotoPath) {
      setIsLoading(true);
      const { data } = supabase.storage.from('property-photos').getPublicUrl(existingPhotoPath);
      supabase.storage
        .from('property-photos')
        .createSignedUrl(existingPhotoPath, 3600)
        .then(({ data: signedData }) => {
          if (signedData?.signedUrl) {
            const img = new window.Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
              setImage(img);
              setStep('crop');
              resetTransform(img);
              setIsLoading(false);
            };
            img.onerror = () => setIsLoading(false);
            img.src = signedData.signedUrl;
          } else {
            setIsLoading(false);
          }
        });
    } else if (open) {
      setStep('upload');
      setImage(null);
      setImageFile(null);
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    }
  }, [open, existingPhotoPath]);

  const resetTransform = (img: HTMLImageElement) => {
    const viewportW = 560;
    const viewportH = viewportW / ASPECT_RATIO;
    const scaleX = viewportW / img.width;
    const scaleY = viewportH / img.height;
    const fitZoom = Math.max(scaleX, scaleY);
    setZoom(fitZoom);
    setOffset({ x: 0, y: 0 });
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      return;
    }
    setImageFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new window.Image();
      img.onload = () => {
        setImage(img);
        setStep('crop');
        resetTransform(img);
      };
      img.src = ev.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const drawPreview = useCallback(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas || !image) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const drawW = image.width * zoom;
    const drawH = image.height * zoom;
    const x = (w - drawW) / 2 + offset.x;
    const y = (h - drawH) / 2 + offset.y;

    ctx.drawImage(image, x, y, drawW, drawH);
  }, [image, zoom, offset]);

  useEffect(() => {
    drawPreview();
  }, [drawPreview]);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => setIsDragging(false);

  // Touch events for mobile crop/zoom
  const touchStartRef = useRef<{ x: number; y: number; dist: number | null }>({ x: 0, y: 0, dist: null });

  const getTouchDist = (touches: React.TouchList) => {
    if (touches.length < 2) return null;
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    e.preventDefault();
    const touch = e.touches[0];
    setIsDragging(true);
    setDragStart({ x: touch.clientX - offset.x, y: touch.clientY - offset.y });
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, dist: getTouchDist(e.touches) };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    e.preventDefault();
    if (e.touches.length >= 2) {
      const newDist = getTouchDist(e.touches);
      if (newDist && touchStartRef.current.dist) {
        const scale = newDist / touchStartRef.current.dist;
        setZoom((prev) => Math.max(0.1, Math.min(5, prev * scale)));
        touchStartRef.current.dist = newDist;
      }
      return;
    }
    if (!isDragging) return;
    const touch = e.touches[0];
    setOffset({
      x: touch.clientX - dragStart.x,
      y: touch.clientY - dragStart.y,
    });
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    e.preventDefault();
    setIsDragging(false);
    touchStartRef.current = { x: 0, y: 0, dist: null };
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.05 : 0.05;
    setZoom((prev) => Math.max(0.1, Math.min(5, prev + delta)));
  };

  const zoomIn = () => setZoom((prev) => Math.min(5, prev + 0.15));
  const zoomOut = () => setZoom((prev) => Math.max(0.1, prev - 0.15));

  const handleReset = () => {
    if (image) resetTransform(image);
  };

  /** Pre-open window synchronously (must be called from user click handler) */
  const tryPreOpenWindow = (): Window | null => {
    if (!preOpenWindow) return null;
    const w = window.open('', '_blank');
    if (!w) {
      toast.error('Popup blocked — please allow popups for this site');
    }
    return w;
  };

  const handleConfirm = async () => {
    if (!image) return;

    // Pre-open the window synchronously BEFORE any async work
    const preOpened = tryPreOpenWindow();
    if (preOpenWindow && !preOpened) return; // popup was blocked

    // Show loading state in pre-opened window
    if (preOpened) {
      preOpened.document.open();
      preOpened.document.write('<html><body style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:sans-serif;color:#666"><p>Generating PDF...</p></body></html>');
      preOpened.document.close();
    }

    setIsLoading(true);

    try {
      const canvas = document.createElement('canvas');
      canvas.width = OUTPUT_WIDTH;
      canvas.height = OUTPUT_HEIGHT;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const previewW = 560;
      const scaleOut = OUTPUT_WIDTH / previewW;

      const drawW = image.width * zoom * scaleOut;
      const drawH = image.height * zoom * scaleOut;
      const x = (OUTPUT_WIDTH - drawW) / 2 + offset.x * scaleOut;
      const y = (OUTPUT_HEIGHT - drawH) / 2 + offset.y * scaleOut;

      ctx.drawImage(image, x, y, drawW, drawH);

      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);

      // Upload to storage
      if (imageFile) {
        const filePath = `${userId}/${entityId}.jpg`;
        const blob = await (await fetch(dataUrl)).blob();
        await supabase.storage
          .from('property-photos')
          .upload(filePath, blob, { contentType: 'image/jpeg', upsert: true });
      }

      onConfirm(dataUrl, preOpened);
    } catch (err) {
      console.error('Error processing photo:', err);
      toast.error('Failed to process photo');
      if (preOpened) preOpened.close();
    } finally {
      setIsLoading(false);
    }
  };

  const handleSkipClick = () => {
    const preOpened = tryPreOpenWindow();
    if (preOpenWindow && !preOpened) return;
    onSkip(preOpened);
  };

  const previewW = 560;
  const previewH = Math.round(previewW / ASPECT_RATIO);

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-[680px] p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-2">
          <DialogTitle className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5 text-primary" />
            Property Photo
          </DialogTitle>
        </DialogHeader>

        {step === 'upload' && (
          <div className="px-6 pb-6">
            <p className="text-sm text-muted-foreground mb-4">
              Optionally add a property photo to your PDF export. You can skip this step.
            </p>
            <div
              className="border-2 border-dashed rounded-xl p-12 text-center cursor-pointer hover:border-primary/50 transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-10 w-10 mx-auto mb-3 text-muted-foreground" />
              <p className="font-medium">Click to upload a photo</p>
              <p className="text-xs text-muted-foreground mt-1">JPG, PNG, or WebP</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileSelect}
            />
            <DialogFooter className="mt-4">
              <Button variant="outline" onClick={handleSkipClick}>
                <SkipForward className="h-4 w-4 mr-2" />
                Skip — Export Without Photo
              </Button>
            </DialogFooter>
          </div>
        )}

        {step === 'crop' && (
          <div className="px-6 pb-6">
            <div className="border rounded-lg bg-muted/30 p-3 mb-3">
              <div className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider mb-2">PDF Preview</div>
              <div className="space-y-1.5">
                <div className="h-6 rounded bg-muted/60 flex items-center px-2">
                  <div className="text-[8px] text-muted-foreground">Company Header</div>
                </div>
                <div className="h-4 rounded bg-muted/40 flex items-center px-2">
                  <div className="text-[8px] text-muted-foreground">Customer Info Bar</div>
                </div>
                <div className="relative overflow-hidden rounded-lg border-2 border-primary/40" style={{ aspectRatio: `${ASPECT_RATIO}` }}>
                  <canvas
                    ref={previewCanvasRef}
                    width={previewW}
                    height={previewH}
                    className="w-full h-full cursor-grab active:cursor-grabbing touch-none"
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                    onWheel={handleWheel}
                    style={{ display: 'block' }}
                  />
                  <div className="absolute top-2 left-2 bg-black/50 text-white text-[9px] px-2 py-0.5 rounded-full">
                    Drag or touch to reposition • Pinch or scroll to zoom
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <div className="h-8 rounded bg-muted/50 flex-1" />
                  <div className="h-8 rounded bg-muted/50 flex-1" />
                </div>
                <div className="h-4 rounded bg-muted/30" />
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 mb-3">
              <Button size="sm" variant="outline" onClick={zoomOut}>
                <ZoomOut className="h-4 w-4" />
              </Button>
              <span className="text-xs font-mono w-14 text-center">{Math.round(zoom * 100)}%</span>
              <Button size="sm" variant="outline" onClick={zoomIn}>
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="ghost" onClick={handleReset}>
                <RotateCcw className="h-4 w-4" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setStep('upload');
                  setImage(null);
                  setImageFile(null);
                }}
              >
                Change Photo
              </Button>
            </div>

            <DialogFooter className="flex gap-2">
              <Button variant="outline" onClick={handleSkipClick}>
                <SkipForward className="h-4 w-4 mr-2" />
                Skip
              </Button>
              <Button onClick={handleConfirm} disabled={isLoading}>
                {isLoading ? 'Processing...' : (
                  <>
                    <Check className="h-4 w-4 mr-2" />
                    Confirm & Export
                  </>
                )}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
