import { assetUrl } from "@/lib/asset-url";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout } from "@/components/public/PublicLayout";
import { RichContent } from "@/components/editor/RichContent";

export const Route = createFileRoute("/programmes/$id")({
  staticData: { sitemap: true },
  head: ({ params }) => ({ links: [{ rel: "canonical", href: `https://albanikatsina.lovable.app/programmes/${params.id}` }], meta: [{ property: "og:url", content: `https://albanikatsina.lovable.app/programmes/${params.id}` },
    { title: "Programme details — Albani Katsina" }, { name: "description", content: "Details of a programme at Albani Katsina." },
    { property: "og:title", content: "Programme details — Albani Katsina" }, { property: "og:description", content: "Details of a programme at Albani Katsina." },
    { property: "og:type", content: "article" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Programme,
});

function Programme() {
  const { id } = Route.useParams();
  const { data, isLoading } = useQuery({ queryKey: ["programme", id], queryFn: async () => (await supabase.from("programmes").select("*").eq("id", id).eq("published", true).maybeSingle()).data });
  return (
    <PublicLayout>
      {isLoading ? <div className="mx-auto max-w-4xl p-16"><div className="h-60 animate-pulse rounded bg-muted" /></div> : !data ? (
        <div className="py-24 text-center"><h1 className="text-2xl font-semibold">Programme not found</h1></div>
      ) : (
        <article>
          {data.image_url && <div className="aspect-[21/9] max-h-[460px] overflow-hidden bg-muted"><img src={assetUrl(data.image_url)} alt="" className="h-full w-full object-cover" /></div>}
          <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
            <Link to="/programmes" className="text-sm font-semibold text-primary">← All programmes</Link>
            <h1 className="mt-4 text-3xl font-semibold sm:text-4xl">{data.title}</h1>
            <p className="mt-3 text-lg text-muted-foreground">{data.description}</p>
            <div className="rule-gold my-8" />
            {data.details_html ? <RichContent id={data.id} html={data.details_html} /> : null}
          </div>
        </article>
      )}
    </PublicLayout>
  );
}
