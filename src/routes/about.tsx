import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout, PageIntro } from "@/components/public/PublicLayout";
import { RichContent } from "@/components/editor/RichContent";
import { SCHOOL_NAME_AR } from "@/lib/school";

export const Route = createFileRoute("/about")({
  staticData: { sitemap: true },
  head: () => ({ links: [{ rel: "canonical", href: "https://albanikatsina.lovable.app/about" }], meta: [{ property: "og:url", content: "https://albanikatsina.lovable.app/about" },
    { title: "About — Albani Katsina" }, { name: "description", content: "History, mission and values of Albani Katsina." },
    { property: "og:title", content: "About — Albani Katsina" }, { property: "og:description", content: "History, mission and values of Albani Katsina." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: About,
});

function About() {
  const { data, isLoading } = useQuery({ queryKey: ["page", "about"], queryFn: async () => (await supabase.from("site_pages").select("*").eq("slug", "about").maybeSingle()).data });
  return (
    <PublicLayout>
      <PageIntro eyebrow="About" title={data?.title || "About Albani Katsina"} />
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <p dir="rtl" lang="ar" className="mb-8 font-arabic text-2xl text-primary">{SCHOOL_NAME_AR}</p>
        {isLoading ? <div className="h-40 animate-pulse rounded bg-muted" /> : data?.content_html ? <RichContent id="about" html={data.content_html} /> :
          <p className="text-muted-foreground">The school's About page has not been written yet.</p>}
      </div>
    </PublicLayout>
  );
}
