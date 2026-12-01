import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Search, Trash2, Pencil, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, EmptyState, TableWrap, StatusBadge, Confirm } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmtDate } from "@/lib/school";
import { removeMedia } from "@/lib/media";
import { useMe, canDo } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/app/news/")({
  staticData: { sitemap: false },
  component: () => <RoleGate roles={["admin", "headmaster"]} module="news"><NewsAdmin /></RoleGate>,
});

function NewsAdmin() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const [q, setQ] = useState("");
  const { data, isLoading } = useQuery({
    queryKey: ["news-admin", q],
    queryFn: async () => { let s = supabase.from("news").select("id, title, status, published_at, created_at, header_image_url").order("created_at", { ascending: false }); if (q.trim()) s = s.ilike("title", `%${q.trim()}%`); return (await s).data ?? []; },
  });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["news-admin"] }); qc.invalidateQueries({ queryKey: ["public-news"] }); };
  const toggle = async (n: any) => { const { error } = await supabase.from("news").update({ status: n.status === "published" ? "draft" : "published" }).eq("id", n.id); if (error) return toast.error(error.message); refresh(); };
  const del = async (n: any) => { const { error } = await supabase.from("news").delete().eq("id", n.id); if (error) return toast.error(error.message); await removeMedia(n.header_image_url); toast.success("Deleted"); refresh(); };
  return (
    <div>
      <PageHeader title="News" subtitle="Drafts stay private; published articles appear on the website immediately"
        actions={canDo(me, "news", "add") && <Button asChild><Link to="/app/news/$id" params={{ id: "new" }}><Plus className="h-4 w-4" />Add news</Link></Button>} />
      <div className="relative mb-4 max-w-md"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pl-9" placeholder="Search titles" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      {isLoading ? <Loading /> : !data?.length ? <EmptyState title="No news yet" /> : (
        <TableWrap><Table><TableHeader><TableRow><TableHead>Title</TableHead><TableHead>Status</TableHead><TableHead>Published</TableHead><TableHead>Created</TableHead><TableHead className="text-right">Actions</TableHead></TableRow></TableHeader>
          <TableBody>{data.map((n) => (
            <TableRow key={n.id}><TableCell className="font-medium">{n.title}</TableCell><TableCell><StatusBadge status={n.status} /></TableCell><TableCell>{fmtDate(n.published_at)}</TableCell><TableCell>{fmtDate(n.created_at)}</TableCell>
              <TableCell className="space-x-1 whitespace-nowrap text-right">
                {canDo(me, "news", "edit") && <Button asChild size="sm" variant="ghost"><Link to="/app/news/$id" params={{ id: n.id }}><Pencil className="h-3.5 w-3.5" />Edit</Link></Button>}
                {canDo(me, "news", "publish") && <Button size="sm" variant="ghost" onClick={() => toggle(n)}>{n.status === "published" ? <><EyeOff className="h-3.5 w-3.5" />Unpublish</> : <><Eye className="h-3.5 w-3.5" />Publish</>}</Button>}
                {canDo(me, "news", "delete") && <Confirm title="Delete this article?" destructive confirmLabel="Delete" onConfirm={() => del(n)} trigger={<Button size="sm" variant="ghost" aria-label="Delete"><Trash2 className="h-3.5 w-3.5" /></Button>} />}
              </TableCell></TableRow>))}</TableBody></Table></TableWrap>
      )}
    </div>
  );
}
