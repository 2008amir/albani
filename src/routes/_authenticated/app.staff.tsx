import { assetUrl } from "@/lib/asset-url";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Pencil, Trash2, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, EmptyState, Confirm } from "@/components/app/bits";
import { ImageField } from "@/components/app/ImageField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CONTACT_TYPES, contactHref } from "@/lib/school";
import { removeMedia } from "@/lib/media";
import { useMe, canDo } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/app/staff")({
  staticData: { sitemap: false },
  component: () => <RoleGate roles={["admin", "headmaster"]} module="staff"><StaffAdmin /></RoleGate>,
});

function StaffAdmin() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const { data, isLoading } = useQuery({ queryKey: ["staff-admin"], queryFn: async () => (await supabase.from("staff").select("*").order("sort_order").order("name")).data ?? [] });
  const [edit, setEdit] = useState<any>(null);
  const [view, setView] = useState<any>(null);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["staff-admin"] }); qc.invalidateQueries({ queryKey: ["public-staff"] }); };
  const save = async () => {
    if (!edit.name?.trim()) return toast.error("Name is required");
    const row = { name: edit.name.trim(), rank: edit.rank?.trim() ?? "", description: edit.description?.trim() ?? "", contact_type: edit.contact_type || null, contact_info: edit.contact_info?.trim() || null, contact_label: edit.contact_label?.trim() || null, image_url: edit.image_url || null, published: edit.published ?? true, sort_order: Number(edit.sort_order) || 0 };
    const { error } = edit.id ? await supabase.from("staff").update(row).eq("id", edit.id) : await supabase.from("staff").insert(row);
    if (error) return toast.error(error.message);
    toast.success("Saved"); setEdit(null); refresh();
  };
  const togglePub = async (s: any) => { const { error } = await supabase.from("staff").update({ published: !s.published }).eq("id", s.id); if (error) return toast.error(error.message); refresh(); };
  const del = async (s: any) => { const { error } = await supabase.from("staff").delete().eq("id", s.id); if (error) return toast.error(error.message); await removeMedia(s.image_url); toast.success("Deleted"); setView(null); refresh(); };
  return (
    <div>
      <PageHeader title="Staff directory" subtitle="Published staff appear on the public Staff Directory" actions={canDo(me, "staff", "add") && <Button onClick={() => setEdit({ published: true })}><Plus className="h-4 w-4" />Add staff</Button>} />
      {isLoading ? <Loading /> : !data?.length ? <EmptyState title="No staff yet" /> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {data.map((s) => (
            <button key={s.id} onClick={() => setView(s)} className="card-surface p-4 text-left transition-colors hover:border-primary/40">
              <div className="aspect-square overflow-hidden rounded bg-accent">{s.image_url ? <img src={assetUrl(s.image_url)} alt="" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center font-serif text-4xl text-accent-foreground">{s.name[0]}</div>}</div>
              <p className="mt-3 font-semibold">{s.name}</p><p className="text-xs uppercase tracking-wider text-primary">{s.rank}</p>
              {!s.published && <p className="mt-1 text-xs text-muted-foreground">Unpublished</p>}
            </button>
          ))}
        </div>
      )}
      <Dialog open={!!view} onOpenChange={(o) => !o && setView(null)}>
        <DialogContent>{view && <>
          <DialogHeader><DialogTitle>{view.name}</DialogTitle></DialogHeader>
          {view.image_url && <img src={assetUrl(view.image_url)} alt="" className="max-h-64 w-full rounded object-cover" />}
          <p className="text-sm font-semibold text-primary">{view.rank}</p><p className="text-sm">{view.description}</p>
          {view.contact_info && <a href={contactHref(view.contact_type, view.contact_info)} className="text-sm text-primary">{view.contact_label || view.contact_info}</a>}
          <DialogFooter className="flex-wrap gap-2">
            {canDo(me, "staff", "publish") && <Button variant="outline" onClick={() => { togglePub(view); setView({ ...view, published: !view.published }); }}>{view.published ? <><EyeOff className="h-4 w-4" />Unpublish</> : <><Eye className="h-4 w-4" />Publish</>}</Button>}
            {canDo(me, "staff", "edit") && <Button variant="outline" onClick={() => { setEdit(view); setView(null); }}><Pencil className="h-4 w-4" />Edit</Button>}
            {canDo(me, "staff", "delete") && <Confirm title="Delete this staff record?" destructive confirmLabel="Delete" onConfirm={() => del(view)} trigger={<Button variant="destructive"><Trash2 className="h-4 w-4" />Delete</Button>} />}
          </DialogFooter></>}
        </DialogContent>
      </Dialog>
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto"><DialogHeader><DialogTitle>{edit?.id ? "Edit staff" : "Add staff"}</DialogTitle></DialogHeader>
          {edit && <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2"><div><Label>Name</Label><Input value={edit.name ?? ""} onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></div><div><Label>Rank</Label><Input value={edit.rank ?? ""} onChange={(e) => setEdit({ ...edit, rank: e.target.value })} /></div></div>
            <div><Label>Description</Label><Textarea value={edit.description ?? ""} onChange={(e) => setEdit({ ...edit, description: e.target.value })} /></div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div><Label>Contact type</Label><Select value={edit.contact_type ?? ""} onValueChange={(v) => setEdit({ ...edit, contact_type: v })}><SelectTrigger><SelectValue placeholder="None" /></SelectTrigger><SelectContent>{CONTACT_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent></Select></div>
              <div><Label>Contact information</Label><Input value={edit.contact_info ?? ""} onChange={(e) => setEdit({ ...edit, contact_info: e.target.value })} /></div>
            </div>
            <div><Label>Label (optional)</Label><Input value={edit.contact_label ?? ""} onChange={(e) => setEdit({ ...edit, contact_label: e.target.value })} /></div>
            <div><Label>Image</Label><ImageField folder="staff" value={edit.image_url ?? null} onChange={(u) => setEdit({ ...edit, image_url: u })} /></div>
            <div className="flex items-center justify-between"><Label>Published</Label><Switch checked={edit.published ?? true} onCheckedChange={(v) => setEdit({ ...edit, published: v })} /></div>
          </div>}
          <DialogFooter><Button onClick={save}>Save</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
