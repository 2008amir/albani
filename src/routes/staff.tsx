import { assetUrl } from "@/lib/asset-url";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout, PageIntro } from "@/components/public/PublicLayout";
import { contactHref } from "@/lib/school";

export const Route = createFileRoute("/staff")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ name: "robots", content: "noindex" },
    { title: "Staff Directory — Albani Katsina" }, { name: "description", content: "Teachers and staff of Albani Katsina." },
    { property: "og:title", content: "Staff Directory — Albani Katsina" }, { property: "og:description", content: "Teachers and staff of Albani Katsina." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Staff,
});

function Staff() {
  const { data, isLoading } = useQuery({ queryKey: ["public-staff"], queryFn: async () => (await supabase.from("staff").select("*").eq("published", true).order("sort_order").order("name")).data ?? [] });
  return (
    <PublicLayout>
      <PageIntro eyebrow="Explore" title="Staff directory" />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        {isLoading ? <div className="h-60 animate-pulse rounded bg-muted" /> : !data?.length ? <div className="card-surface px-6 py-16 text-center"><h3 className="text-lg font-semibold">No staff listed yet</h3></div> : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {data.map((s) => {
              const href = contactHref(s.contact_type, s.contact_info);
              return (
                <div key={s.id} className="card-surface p-5 text-center">
                  <div className="mx-auto h-28 w-28 overflow-hidden rounded-full bg-accent">
                    {s.image_url ? <img src={assetUrl(s.image_url)} alt={s.name} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center font-serif text-3xl text-accent-foreground">{s.name.slice(0, 1)}</div>}
                  </div>
                  <h3 className="mt-4 font-semibold">{s.name}</h3>
                  <p className="text-xs font-semibold uppercase tracking-wider text-primary">{s.rank}</p>
                  <p className="mt-2 text-sm text-muted-foreground">{s.description}</p>
                  {href && <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="mt-3 inline-block text-sm font-semibold text-primary hover:underline">{s.contact_label || s.contact_info}</a>}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
