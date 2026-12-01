import { assetUrl } from "@/lib/asset-url";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Pencil, Trash2, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, EmptyState, Confirm, StatusBadge } from "@/components/app/bits";
import { ImageField } from "@/components/app/ImageField";
import { LazyRichEditor } from "@/components/editor/LazyRichEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { removeMedia } from "@/lib/media";
import { useMe, canDo } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/app/programmes")({
  staticData: { sitemap: false },
  component: () => <RoleGate roles={["admin", "headmaster"]} module="programmes"><ProgrammesAdmin /></RoleGate>,
});

function ProgrammesAdmin() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const { data, isLoading } = useQuery({ queryKey: ["programmes-admin"], queryFn: async () => (await supabase.from("programmes").select("*").order("created_at")).data ?? [] });
  const [edit, setEdit] = useState<any>(null);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["programmes-admin"] }); qc.invalidateQueries({ queryKey: ["public-programmes"] }); };
  const save = async () => {
    if (!edit.title?.trim()) return toast.error("Title is required");
    const row = { title: edit.title.trim(), description: edit.description?.trim() ?? "", details_html: edit.details_html ?? "", image_url: edit.image_url ?? null, published: !!edit.published };
    const { error } = edit.id ? await supabase.from("programmes").update(row).eq("id", edit.id) : await supabase.from("programmes").insert(row);
    if (error) return toast.error(error.message);
    toast.success("Programme saved"); setEdit(null); refresh();
  };
  const toggle = async (p: any) => { const { error } = await supabase.from("programmes").update({ published: !p.published }).eq("id", p.id); if (error) return toast.error(error.message); refresh(); };
  const del = async (p: any) => { const { error } = await supabase.from("programmes").delete().eq("id", p.id); if (error) return toast.error(error.message); await removeMedia(p.image_url); refresh(); toast.success("Deleted"); };

  if (edit) return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={edit.id ? "Edit programme" : "Add programme"} actions={<><Button variant="outline" onClick={() => setEdit(null)}>Cancel</Button><Button onClick={save}>Save</Button></>} />
      <div className="space-y-4">
        <div><Label>Image</Label><ImageField folder="programmes" crop={4 / 3} value={edit.image_url ?? null} onChange={(u) => setEdit({ ...edit, image_url: u })} /></div>
        <div><Label>Title</Label><Input value={edit.title ?? ""} onChange={(e) => setEdit({ ...edit, title: e.target.value })} /></div>
        <div><Label>Description</Label><Textarea value={edit.description ?? ""} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></div>
        <div><Label>Complete details</Label><div className="mt-2"><LazyRichEditor value={edit.details_html ?? ""} onChange={(h) => setEdit((x: any) => ({ ...x, details_html: h }))} /></div></div>
        {canDo(me, "programmes", "publish") && <div className="flex items-center gap-3"><Switch checked={!!edit.published} onCheckedChange={(v) => setEdit({ ...edit, published: v })} /><Label>Published</Label></div>}
      </div>
    </div>
  );
  return (
    <div>
      <PageHeader title="Programmes" actions={canDo(me, "programmes", "add") && <Button onClick={() => setEdit({ published: false })}><Plus className="h-4 w-4" />Add programme</Button>} />
      {isLoading ? <Loading /> : !data?.length ? <EmptyState title="No programmes yet" /> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((p) => (
            <div key={p.id} className="card-surface overflow-hidden">
              <div className="aspect-[4/3] bg-muted">{p.image_url && <img src={assetUrl(p.image_url)} alt="" className="h-full w-full object-cover" />}</div>
              <div className="p-4"><div className="flex items-start justify-between gap-2"><h3 className="font-semibold">{p.title}</h3><StatusBadge status={p.published ? "published" : "draft"} /></div>
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{p.description}</p>
                <div className="mt-3 flex gap-1">
                  {canDo(me, "programmes", "edit") && <Button size="sm" variant="ghost" onClick={() => setEdit(p)}><Pencil className="h-3.5 w-3.5" />Edit</Button>}
                  {canDo(me, "programmes", "publish") && <Button size="sm" variant="ghost" onClick={() => toggle(p)}>{p.published ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}{p.published ? "Unpublish" : "Publish"}</Button>}
                  {canDo(me, "programmes", "delete") && <Confirm title="Delete programme?" destructive confirmLabel="Delete" onConfirm={() => del(p)} trigger={<Button size="sm" variant="ghost" aria-label="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>} />}
                </div></div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
