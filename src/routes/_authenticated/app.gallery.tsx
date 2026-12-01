import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Upload, Trash2, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, EmptyState, Confirm } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { uploadMedia, removeMedia } from "@/lib/media";
import { useMe, canDo } from "@/lib/me";
import { assetUrl } from "@/lib/asset-url";
import { portalHead } from "@/components/app/bits";

export const Route = createFileRoute("/_authenticated/app/gallery")({
  staticData: { sitemap: false },
  head: () => portalHead("Photo gallery", "Manage school gallery photographs and bilingual captions."),
  component: () => <RoleGate roles={["admin", "headmaster"]} module="gallery"><GalleryAdmin /></RoleGate>,
});

function GalleryAdmin() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const ref = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const { data, isLoading } = useQuery({ queryKey: ["gallery-admin"], queryFn: async () => (await supabase.from("gallery").select("*").order("created_at", { ascending: false })).data ?? [] });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["gallery-admin"] }); qc.invalidateQueries({ queryKey: ["public-gallery"] }); };
  const uploadMany = async (files: FileList) => {
    const list = Array.from(files);
    setProgress({ done: 0, total: list.length });
    let ok = 0;
    for (const [i, f] of list.entries()) {
      try {
        const { path, url } = await uploadMedia(f, "gallery", f.name);
        const { error } = await supabase.from("gallery").insert({ storage_path: path, image_url: url, caption: f.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " ") });
        if (error) { await removeMedia(path); throw error; }
        ok++;
      } catch (e) { toast.error(`${f.name}: ${e instanceof Error ? e.message : (e as any)?.message}`); }
      setProgress({ done: i + 1, total: list.length });
    }
    setProgress(null);
    if (ok) toast.success(`${ok} image${ok > 1 ? "s" : ""} uploaded`);
    refresh();
  };
  const update = async (id: string, patch: any) => { const { error } = await supabase.from("gallery").update(patch).eq("id", id); if (error) return toast.error(error.message); refresh(); };
  const del = async (g: any) => {
    const { error } = await supabase.from("gallery").delete().eq("id", g.id);
    if (error) return toast.error(error.message);
    await removeMedia(g.storage_path);
    toast.success("Deleted"); refresh();
  };
  return (
    <div>
      <PageHeader title="Photo gallery" subtitle="Published images appear on the public gallery" actions={canDo(me, "gallery", "add") && <Button disabled={!!progress} onClick={() => ref.current?.click()}><Upload className="h-4 w-4" />Upload images</Button>} />
      <input ref={ref} type="file" accept="image/*" multiple className="hidden" onChange={(e) => { if (e.target.files?.length) void uploadMany(e.target.files); e.target.value = ""; }} />
      {progress && <div className="card-surface mb-4 p-4"><p className="mb-2 text-sm">Uploading {progress.done} of {progress.total}…</p><Progress value={(progress.done / progress.total) * 100} /></div>}
      {isLoading ? <Loading /> : !data?.length ? <EmptyState title="No images yet" body="Upload photographs of school life." /> : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {data.map((g) => (
            <div key={g.id} className="card-surface overflow-hidden">
              <a href={assetUrl(g.image_url)} target="_blank" rel="noreferrer" className="block aspect-square bg-muted"><img src={assetUrl(g.image_url)} alt={g.caption.split("\n")[0]} className={`h-full w-full object-cover ${g.published ? "" : "opacity-50"}`} loading="lazy" /></a>
              <div className="space-y-2 p-3">
                <Input aria-label="English title" defaultValue={g.caption.split("\n")[0]} disabled={!canDo(me, "gallery", "edit")} onBlur={(e) => { const caption = [e.target.value, ...g.caption.split("\n").slice(1)].join("\n"); if (caption !== g.caption) void update(g.id, { caption }); }} />
                <Input aria-label="Arabic subtitle" lang="ar" dir="rtl" defaultValue={g.caption.split("\n").slice(1).join("\n")} disabled={!canDo(me, "gallery", "edit")} onBlur={(e) => { const caption = [g.caption.split("\n")[0], e.target.value].filter(Boolean).join("\n"); if (caption !== g.caption) void update(g.id, { caption }); }} />
                <div className="flex justify-between">
                  {canDo(me, "gallery", "publish") ? <Button size="sm" variant="ghost" onClick={() => update(g.id, { published: !g.published })}>{g.published ? <><EyeOff className="h-3.5 w-3.5" />Unpublish</> : <><Eye className="h-3.5 w-3.5" />Publish</>}</Button> : <span />}
                  {canDo(me, "gallery", "delete") && <Confirm title="Delete this image?" body="The file is removed from storage." destructive confirmLabel="Delete" onConfirm={() => del(g)} trigger={<Button size="sm" variant="ghost" aria-label="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>} />}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
