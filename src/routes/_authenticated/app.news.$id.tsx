import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading } from "@/components/app/bits";
import { ImageField } from "@/components/app/ImageField";
import { LazyRichEditor } from "@/components/editor/LazyRichEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useMe, canDo } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/app/news/$id")({
  staticData: { sitemap: false },
  component: () => <RoleGate roles={["admin", "headmaster"]} module="news"><NewsEditor /></RoleGate>,
});

const textOf = (html: string) => html.replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim();

function NewsEditor() {
  const { id } = Route.useParams();
  const isNew = id === "new";
  const nav = useNavigate();
  const qc = useQueryClient();
  const { data: me } = useMe();
  const { data, isLoading } = useQuery({ enabled: !isNew, queryKey: ["news-edit", id], queryFn: async () => (await supabase.from("news").select("*").eq("id", id).single()).data });
  const [f, setF] = useState({ title: "", description: "", content_html: "", header_image_url: null as string | null });
  const [busy, setBusy] = useState<null | "draft" | "published">(null);
  useEffect(() => { if (data) setF({ title: data.title, description: data.description, content_html: data.content_html, header_image_url: data.header_image_url }); }, [data]);
  if (!isNew && isLoading) return <Loading />;

  const save = async (status: "draft" | "published") => {
    if (f.title.trim().length < 3) return toast.error("Title must be at least 3 characters");
    if (status === "published" && !textOf(f.content_html) && !/<img|<iframe|<video/i.test(f.content_html)) return toast.error("Write the article contents before posting");
    if (status === "published" && !canDo(me, "news", "publish")) return toast.error("You do not have permission to publish");
    setBusy(status);
    const row = { title: f.title.trim(), description: f.description.trim(), content_html: f.content_html, header_image_url: f.header_image_url, status };
    const { data: saved, error } = isNew ? await supabase.from("news").insert(row).select("id").single() : await supabase.from("news").update(row).eq("id", id).select("id").single();
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success(status === "published" ? "Posted — live on the website" : "Draft saved");
    qc.invalidateQueries({ queryKey: ["news-admin"] }); qc.invalidateQueries({ queryKey: ["public-news"] }); qc.invalidateQueries({ queryKey: ["news-edit", saved.id] });
    if (isNew) nav({ to: "/app/news/$id", params: { id: saved.id }, replace: true });
  };

  return (
    <div className="mx-auto max-w-5xl">
      <Link to="/app/news" className="text-sm text-primary">← News</Link>
      <PageHeader title={isNew ? "Add news" : "Edit news"} subtitle={data?.status === "published" ? "This article is live" : "Draft — not visible publicly"}
        actions={<>
          <Button variant="outline" disabled={!!busy} onClick={() => save("draft")}>{busy === "draft" && <Loader2 className="h-4 w-4 animate-spin" />}{data?.status === "published" ? "Unpublish & save draft" : "Save draft"}</Button>
          {canDo(me, "news", "publish") && <Button disabled={!!busy} onClick={() => save("published")}>{busy === "published" && <Loader2 className="h-4 w-4 animate-spin" />}{data?.status === "published" ? "Update" : "Post"}</Button>}
        </>} />
      <div className="space-y-5">
        <div><Label>Header image</Label><p className="mb-2 text-xs text-muted-foreground">You'll crop it to 16:9 before upload.</p><ImageField folder="news/headers" crop={16 / 9} value={f.header_image_url} onChange={(u) => setF({ ...f, header_image_url: u })} /></div>
        <div><Label>Title</Label><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
        <div><Label>Description</Label><Textarea rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
        <div><Label>Full contents</Label><div className="mt-2"><LazyRichEditor value={f.content_html} onChange={(html) => setF((x) => ({ ...x, content_html: html }))} /></div></div>
      </div>
    </div>
  );
}
