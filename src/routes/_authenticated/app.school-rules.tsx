import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, portalHead } from "@/components/app/bits";
import { RichContent } from "@/components/editor/RichContent";
import { LazyRichEditor } from "@/components/editor/LazyRichEditor";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { fmtDateTime } from "@/lib/school";
import { useMe, canDo } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/app/school-rules")({
  staticData: { sitemap: false },
  head: () => portalHead("School Rules", "View and update the school rules shown on every student profile form."),
  component: () => <RoleGate roles={["admin", "headmaster"]} module="students"><SchoolRules /></RoleGate>,
});

function SchoolRules() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const canEdit = canDo(me, "students", "edit");
  const [tab, setTab] = useState("rules");
  const [html, setHtml] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { data, isLoading } = useQuery({
    queryKey: ["page", "school-rules"],
    queryFn: async () => (await supabase.from("site_pages").select("content_html, updated_at").eq("slug", "school-rules").maybeSingle()).data,
  });
  const save = async () => {
    setBusy(true);
    const { error } = await supabase.from("site_pages").update({ content_html: html ?? data?.content_html ?? "", updated_at: new Date().toISOString() }).eq("slug", "school-rules");
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("School rules updated");
    setHtml(null);
    await qc.invalidateQueries({ queryKey: ["page", "school-rules"] });
    setTab("rules");
  };
  return (
    <div>
      <PageHeader title="School Rules" subtitle="These rules appear on every student's profile form" />
      {isLoading ? <Loading /> : (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="mb-4"><TabsTrigger value="rules">The rules</TabsTrigger>{canEdit && <TabsTrigger value="update">Update rules</TabsTrigger>}</TabsList>
          <TabsContent value="rules">
            <div className="card-surface p-6">
              {data?.content_html ? <RichContent html={data.content_html} id="school-rules-view" /> : <p className="text-sm text-muted-foreground">No rules written yet.</p>}
              {data?.updated_at && <p className="mt-6 text-xs text-muted-foreground">Last updated {fmtDateTime(data.updated_at)}</p>}
            </div>
          </TabsContent>
          {canEdit && <TabsContent value="update" className="space-y-4">
            <LazyRichEditor value={html ?? data?.content_html ?? ""} onChange={setHtml} />
            <Button onClick={save} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Update</Button>
          </TabsContent>}
        </Tabs>
      )}
    </div>
  );
}
