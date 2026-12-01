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
import { useMe, canDo } from "@/lib/me";
import { parentPrefix, studentPrefix, undertakingHtml } from "@/lib/student-form";

export const Route = createFileRoute("/_authenticated/app/undertaking-form")({
  staticData: { sitemap: false },
  head: () => portalHead("Undertaking Form", "Edit the parent and student undertakings on the student profile form."),
  component: () => <RoleGate roles={["admin", "headmaster"]} module="students"><UndertakingForm /></RoleGate>,
});

const TABS = [
  { value: "parent-undertaking", label: "Parents", prefix: parentPrefix("…………", "…………") },
  { value: "student-undertaking", label: "Students", prefix: studentPrefix("…………") },
];

function UndertakingForm() {
  const { data: me } = useMe();
  const canEdit = canDo(me, "students", "edit");
  return (
    <div>
      <PageHeader title="Undertaking Form" subtitle="The text that follows “I, …………,” on every student's profile form" />
      <Tabs defaultValue="parent-undertaking">
        <TabsList className="mb-4">{TABS.map((t) => <TabsTrigger key={t.value} value={t.value}>{t.label}</TabsTrigger>)}</TabsList>
        {TABS.map((t) => <TabsContent key={t.value} value={t.value}><Editor slug={t.value} prefix={t.prefix} canEdit={canEdit} /></TabsContent>)}
      </Tabs>
    </div>
  );
}

function Editor({ slug, prefix, canEdit }: { slug: string; prefix: string; canEdit: boolean }) {
  const qc = useQueryClient();
  const [html, setHtml] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const { data, isLoading } = useQuery({
    queryKey: ["page", slug],
    queryFn: async () => (await supabase.from("site_pages").select("content_html").eq("slug", slug).maybeSingle()).data,
  });
  if (isLoading) return <Loading />;
  const current = html ?? data?.content_html ?? "";
  const save = async () => {
    setBusy(true);
    const { error } = await supabase.from("site_pages").update({ content_html: current, updated_at: new Date().toISOString() }).eq("slug", slug);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Undertaking updated");
    setHtml(null);
    await qc.invalidateQueries({ queryKey: ["page", slug] });
  };
  return (
    <div className="space-y-4">
      <div className="card-surface p-5">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Current undertaking</p>
        <RichContent html={undertakingHtml(prefix, data?.content_html ?? "")} id={`${slug}-view`} />
      </div>
      {canEdit && <>
        <p className="text-sm text-muted-foreground">Write what comes after <strong>“{prefix}”</strong></p>
        <LazyRichEditor value={current} onChange={setHtml} />
        <Button onClick={save} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Update</Button>
      </>}
    </div>
  );
}
