import { assetUrl } from "@/lib/asset-url";
import { useRef, useState } from "react";
import { Loader2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { uploadMedia } from "@/lib/media";
import { ImageCropper } from "@/components/app/ImageCropper";

export function ImageField({ value, onChange, folder, crop }: { value: string | null; onChange: (url: string | null) => void; folder: string; crop?: number }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<File | null>(null);
  const upload = async (blob: Blob, name: string) => {
    setBusy(true);
    try { const { url } = await uploadMedia(blob, folder, name); onChange(url); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Upload failed"); }
    finally { setBusy(false); }
  };
  return (
    <div className="space-y-2">
      {value ? (
        <div className="relative overflow-hidden rounded border border-border bg-muted">
          <img src={assetUrl(value)} alt="" className="max-h-56 w-full object-cover" />
          <button type="button" aria-label="Remove image" onClick={() => onChange(null)} className="absolute right-2 top-2 rounded-full bg-card p-1 shadow"><X className="h-4 w-4" /></button>
        </div>
      ) : null}
      <Button type="button" variant="outline" disabled={busy} onClick={() => ref.current?.click()}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}{value ? "Replace image" : "Upload image"}</Button>
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => {
        const f = e.target.files?.[0]; e.target.value = "";
        if (!f) return;
        if (crop) setPending(f); else void upload(f, f.name);
      }} />
      {crop && <ImageCropper file={pending} aspect={crop} onCancel={() => setPending(null)} onDone={(b) => { setPending(null); void upload(b, "header.jpg"); }} />}
    </div>
  );
}
