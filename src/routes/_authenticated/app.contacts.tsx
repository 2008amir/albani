import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, EmptyState, Confirm } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CONTACT_TYPES, contactHref } from "@/lib/school";
import { useMe, canDo } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/app/contacts")({
  staticData: { sitemap: false },
  component: () => <RoleGate roles={["admin", "headmaster"]} module="contacts"><Contacts /></RoleGate>,
});

function Contacts() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const { data, isLoading } = useQuery({ queryKey: ["contacts-admin"], queryFn: async () => (await supabase.from("contacts").select("*").order("sort_order").order("created_at")).data ?? [] });
  const [edit, setEdit] = useState<any>(null);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["contacts-admin"] }); qc.invalidateQueries({ queryKey: ["public-contacts"] }); };
  const save = async () => {
    if (!edit.contact_type || !edit.info?.trim()) return toast.error("Choose a type and enter the contact information");
    if (edit.contact_type === "email" && !/^\S+@\S+\.\S+$/.test(edit.info.trim())) return toast.error("Enter a valid email");
    const row = { contact_type: edit.contact_type, info: edit.info.trim(), label: edit.label?.trim() || null, published: edit.published ?? true, sort_order: Number(edit.sort_order) || 0 };
    const { error } = edit.id ? await supabase.from("contacts").update(row).eq("id", edit.id) : await supabase.from("contacts").insert(row);
    if (error) return toast.error(error.message);
    toast.success("Contact saved"); setEdit(null); refresh();
  };
  const del = async (id: string) => { const { error } = await supabase.from("contacts").delete().eq("id", id); if (error) return toast.error(error.message); toast.success("Deleted"); refresh(); };
  return (
    <div>
      <PageHeader title="Contacts" subtitle="Shown on the public Contact page and footer" actions={canDo(me, "contacts", "add") && <Button onClick={() => setEdit({ published: true })}><Plus className="h-4 w-4" />Add contact</Button>} />
      {isLoading ? <Loading /> : !data?.length ? <EmptyState title="No contacts yet" body="Add the school's email, phone and social media accounts." /> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((c) => {
            const href = contactHref(c.contact_type, c.info);
            return (
              <div key={c.id} className="card-surface p-5">
                <div className="flex items-start justify-between"><p className="text-xs font-semibold uppercase tracking-widest text-gold">{CONTACT_TYPES.find((t) => t.value === c.contact_type)?.label}</p>{!c.published && <span className="text-xs text-muted-foreground">Hidden</span>}</div>
                <p className="mt-2 font-medium">{c.label || c.info}</p>
                {c.label && <p className="text-sm text-muted-foreground break-words">{c.info}</p>}
                {href && <a href={href} target="_blank" rel="noreferrer" className="mt-1 block text-xs text-primary break-all">{href}</a>}
                <div className="mt-4 flex gap-2">
                  {canDo(me, "contacts", "edit") && <Button size="sm" variant="outline" onClick={() => setEdit(c)}><Pencil className="h-3.5 w-3.5" />Edit</Button>}
                  {canDo(me, "contacts", "delete") && <Confirm title="Delete this contact?" destructive confirmLabel="Delete" onConfirm={() => del(c.id)} trigger={<Button size="sm" variant="ghost"><Trash2 className="h-3.5 w-3.5" />Delete</Button>} />}
                </div>
              </div>
            );
          })}
        </div>
      )}
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent><DialogHeader><DialogTitle>{edit?.id ? "Edit contact" : "Add contact"}</DialogTitle></DialogHeader>
          {edit && <div className="space-y-3">
            <div><Label>Contact type</Label><Select value={edit.contact_type ?? ""} onValueChange={(v) => setEdit({ ...edit, contact_type: v })}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{CONTACT_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent></Select></div>
            <div><Label>Contact information</Label><Input placeholder="Email, number, @handle or profile URL" value={edit.info ?? ""} onChange={(e) => setEdit({ ...edit, info: e.target.value })} /></div>
            <div><Label>Display label (optional)</Label><Input value={edit.label ?? ""} onChange={(e) => setEdit({ ...edit, label: e.target.value })} /></div>
            <div className="flex items-center justify-between"><Label>Show publicly</Label><Switch checked={edit.published ?? true} onCheckedChange={(v) => setEdit({ ...edit, published: v })} /></div>
          </div>}
          <DialogFooter><Button onClick={save}>Save</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
