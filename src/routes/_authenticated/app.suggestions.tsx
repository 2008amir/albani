import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, EmptyState, TableWrap, StatusBadge, Confirm } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmtDateTime } from "@/lib/school";
import { useMe, canDo } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/app/suggestions")({
  staticData: { sitemap: false },
  component: () => <RoleGate roles={["admin", "headmaster"]} module="suggestions"><Suggestions /></RoleGate>,
});

function Suggestions() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const [tab, setTab] = useState("new");
  const [open, setOpen] = useState<any>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["suggestions", tab],
    queryFn: async () => { let q = supabase.from("suggestions").select("*").order("created_at", { ascending: false }); if (tab !== "all") q = q.eq("status", tab); return (await q).data ?? []; },
  });
  const setStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("suggestions").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(`Marked ${status}`); setOpen(null); qc.invalidateQueries({ queryKey: ["suggestions"] });
  };
  const del = async (id: string) => {
    const { error, count } = await supabase.from("suggestions").delete({ count: "exact" }).eq("id", id);
    if (error) return toast.error(error.message);
    if (!count) return toast.error("Only archived suggestions can be deleted");
    toast.success("Deleted"); setOpen(null); qc.invalidateQueries({ queryKey: ["suggestions"] });
  };
  const canEdit = canDo(me, "suggestions", "edit");
  return (
    <div>
      <PageHeader title="Suggestions" subtitle="Submitted from the public website" />
      <Tabs value={tab} onValueChange={setTab} className="mb-4"><TabsList>{["new", "reviewed", "resolved", "archived", "all"].map((t) => <TabsTrigger key={t} value={t} className="capitalize">{t}</TabsTrigger>)}</TabsList></Tabs>
      {isLoading ? <Loading /> : !data?.length ? <EmptyState title="No suggestions here" /> : (
        <TableWrap><Table><TableHeader><TableRow><TableHead>Sender</TableHead><TableHead>Email</TableHead><TableHead>Suggestion</TableHead><TableHead>Submitted</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
          <TableBody>{data.map((s) => (
            <TableRow key={s.id} className="cursor-pointer" onClick={() => setOpen(s)}><TableCell className="font-medium">{s.full_name}</TableCell><TableCell>{s.email}</TableCell><TableCell className="max-w-sm truncate">{s.body}</TableCell><TableCell className="whitespace-nowrap">{fmtDateTime(s.created_at)}</TableCell><TableCell><StatusBadge status={s.status} /></TableCell></TableRow>))}</TableBody></Table></TableWrap>
      )}
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent><DialogHeader><DialogTitle>Suggestion from {open?.full_name}</DialogTitle></DialogHeader>
          {open && <div className="space-y-3 text-sm"><p className="text-muted-foreground"><a className="text-primary" href={`mailto:${open.email}`}>{open.email}</a> · {fmtDateTime(open.created_at)}</p><p className="whitespace-pre-wrap">{open.body}</p></div>}
          <DialogFooter className="flex-wrap gap-2">
            {canEdit && open?.status !== "reviewed" && <Button variant="outline" onClick={() => setStatus(open.id, "reviewed")}>Mark reviewed</Button>}
            {canEdit && open?.status !== "resolved" && <Button variant="outline" onClick={() => setStatus(open.id, "resolved")}>Mark resolved</Button>}
            {canEdit && open?.status !== "archived" && <Button variant="outline" onClick={() => setStatus(open.id, "archived")}>Archive</Button>}
            {canDo(me, "suggestions", "delete") && open?.status === "archived" && <Confirm title="Delete permanently?" body="Archived suggestions may be deleted under the retention policy. This cannot be undone." destructive confirmLabel="Delete" onConfirm={() => del(open.id)} trigger={<Button variant="destructive">Delete</Button>} />}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
