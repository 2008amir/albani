import { assetUrl } from "@/lib/asset-url";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout, PageIntro } from "@/components/public/PublicLayout";

export const Route = createFileRoute("/programmes/")({
  staticData: { sitemap: true },
  head: () => ({ links: [{ rel: "canonical", href: "https://albanikatsina.lovable.app/programmes" }], meta: [{ property: "og:url", content: "https://albanikatsina.lovable.app/programmes" },
    { title: "Programmes — Albani Katsina" }, { name: "description", content: "Programmes offered at Albani Katsina." },
    { property: "og:title", content: "Programmes — Albani Katsina" }, { property: "og:description", content: "Programmes offered at Albani Katsina." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Programmes,
});

function Programmes() {
  const { data, isLoading } = useQuery({ queryKey: ["public-programmes"], queryFn: async () => (await supabase.from("programmes").select("id, title, description, image_url").eq("published", true).order("created_at")).data ?? [] });
  return (
    <PublicLayout>
      <PageIntro eyebrow="Explore" title="Programmes" />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        {isLoading ? <div className="h-60 animate-pulse rounded bg-muted" /> : !data?.length ? <div className="card-surface px-6 py-16 text-center"><h3 className="text-lg font-semibold">No programmes published yet</h3></div> : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.map((p) => (
              <div key={p.id} className="card-surface flex flex-col overflow-hidden">
                <div className="aspect-[4/3] bg-muted">{p.image_url && <img src={assetUrl(p.image_url)} alt="" className="h-full w-full object-cover" loading="lazy" />}</div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-lg font-semibold">{p.title}</h3>
                  <p className="mt-2 flex-1 text-sm text-muted-foreground line-clamp-4">{p.description}</p>
                  <Link to="/programmes/$id" params={{ id: p.id }} className="mt-4 text-sm font-semibold text-primary hover:underline">View details →</Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
