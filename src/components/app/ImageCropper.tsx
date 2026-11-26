import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** Crop an image to a fixed aspect ratio before upload. Drag to position, slider to zoom. */
export function ImageCropper({ file, aspect = 16 / 9, onCancel, onDone }: {
  file: File | null; aspect?: number; onCancel: () => void; onDone: (blob: Blob) => void;
}) {
  const [src, setSrc] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [off, setOff] = useState({ x: 0, y: 0 });
  const imgRef = useRef<HTMLImageElement>(null);
  const drag = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const W = 560, H = Math.round(W / aspect);

  useEffect(() => {
    if (!file) return;
    const u = URL.createObjectURL(file);
    setSrc(u); setZoom(1); setOff({ x: 0, y: 0 });
    return () => URL.revokeObjectURL(u);
  }, [file]);

  const baseScale = () => {
    const img = imgRef.current;
    if (!img) return 1;
    return Math.max(W / img.naturalWidth, H / img.naturalHeight);
  };

  const exportCrop = () => {
    const img = imgRef.current;
    if (!img) return;
    const s = baseScale() * zoom;
    const outW = 1600, outH = Math.round(outW / aspect);
    const canvas = document.createElement("canvas");
    canvas.width = outW; canvas.height = outH;
    const ctx = canvas.getContext("2d")!;
    const dispW = img.naturalWidth * s, dispH = img.naturalHeight * s;
    const left = (W - dispW) / 2 + off.x, top = (H - dispH) / 2 + off.y;
    const sx = -left / s, sy = -top / s, sw = W / s, sh = H / s;
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
    canvas.toBlob((b) => b && onDone(b), "image/jpeg", 0.88);
  };

  const s = baseScale() * zoom;
  return (
    <Dialog open={!!file} onOpenChange={(o) => !o && onCancel()}>
      <DialogContent className="max-w-[620px]">
        <DialogHeader><DialogTitle>Crop header image</DialogTitle></DialogHeader>
        <div
          className="relative mx-auto touch-none overflow-hidden rounded-md bg-muted cursor-move"
          style={{ width: "100%", maxWidth: W, aspectRatio: `${aspect}` }}
          onPointerDown={(e) => { (e.target as Element).setPointerCapture(e.pointerId); drag.current = { x: e.clientX, y: e.clientY, ox: off.x, oy: off.y }; }}
          onPointerMove={(e) => { if (drag.current) setOff({ x: drag.current.ox + e.clientX - drag.current.x, y: drag.current.oy + e.clientY - drag.current.y }); }}
          onPointerUp={() => { drag.current = null; }}
        >
          {src && (
            <img ref={imgRef} src={src} alt="" draggable={false} onLoad={() => setZoom(1)}
              className="absolute left-1/2 top-1/2 max-w-none select-none"
              style={{ width: imgRef.current ? imgRef.current.naturalWidth * s : undefined, transform: `translate(calc(-50% + ${off.x}px), calc(-50% + ${off.y}px))` }} />
          )}
        </div>
        <div className="flex items-center gap-3"><span className="text-xs text-muted-foreground">Zoom</span><Slider min={1} max={3} step={0.01} value={[zoom]} onValueChange={(v) => setZoom(v[0] ?? 1)} /></div>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>Cancel</Button>
          <Button onClick={exportCrop}>Use image</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
