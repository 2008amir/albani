import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Camera, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PhotoCropDialog } from "@/components/app/PhotoCropDialog";
import { studentPhotoUrl } from "@/lib/student-qr";
import { staffPhoneSchema, type StaffCard } from "@/lib/staff-card";

/** Passport photo and phone number a staff member fills in for their own ID card. */
export function StaffProfileForm({ card }: { card: StaffCard }) {
  const qc = useQueryClient();
  const [phone, setPhone] = useState(card.phone ?? "");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  useEffect(() => { setPhone(card.phone ?? ""); }, [card.phone]);
  const refresh = () => qc.invalidateQueries({ queryKey: ["staff-cards"] });

  const pick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast.error("Choose an image file");
    if (file.size > 10 * 1024 * 1024) return toast.error("Photo must be under 10 MB");
    setCropSrc(URL.createObjectURL(file));
  };
  const closeCrop = () => { if (cropSrc) URL.revokeObjectURL(cropSrc); setCropSrc(null); };
  const saveCropped = async (file: Blob) => {
    closeCrop();
    setUploading(true);
    const path = `staff-photos/${card.user_id}/${Date.now()}.jpg`;
    const up = await supabase.storage.from("media").upload(path, file, { contentType: "image/jpeg" });
    const rpc = up.error ? null : await supabase.rpc("set_my_staff_profile", { _phone: card.phone ?? "", _photo_path: path });
    setUploading(false);
    const err = up.error ?? rpc?.error;
    if (err) return toast.error(err.message);
    toast.success("Passport photo uploaded");
    refresh();
  };
  const save = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = staffPhoneSchema.safeParse(phone);
    if (!parsed.success) return toast.error(parsed.error.issues[0]?.message ?? "Enter a valid phone number");
    setSaving(true);
    const { error } = await supabase.rpc("set_my_staff_profile", { _phone: parsed.data });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Profile updated");
    refresh();
  };
  const photo = studentPhotoUrl(card.photo_path);
  return (
    <form onSubmit={save} className="card-surface p-5">
      <h2 className="font-semibold">My profile</h2>
      <p className="mt-1 text-sm text-muted-foreground">Your passport photo and phone number appear on your staff ID card.</p>
      <div className="mt-4 flex items-center gap-4">
        {photo ? <img src={photo} alt="Your passport photo" className="h-28 w-28 shrink-0 rounded-md border-2 border-gold object-cover" />
          : <div className="grid h-28 w-28 shrink-0 place-items-center rounded-md border-2 border-dashed border-border bg-muted text-muted-foreground"><Camera className="h-8 w-8" /></div>}
        <Button type="button" variant="outline" disabled={uploading} asChild>
          <label className="cursor-pointer">{uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}{card.photo_path ? "Change photo" : "Upload photo"}
            <input type="file" accept="image/*" className="sr-only" onChange={pick} disabled={uploading} /></label>
        </Button>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div className="min-w-0 space-y-1.5"><Label htmlFor="staff-phone">Phone number</Label>
          <Input id="staff-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="e.g. 0803 000 0000" maxLength={20} value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
        <Button type="submit" disabled={saving}>{saving && <Loader2 className="h-4 w-4 animate-spin" />}Save profile</Button>
      </div>
      <PhotoCropDialog src={cropSrc} onCancel={closeCrop} onDone={saveCropped} />
    </form>
  );
}
