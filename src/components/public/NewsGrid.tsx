import { assetUrl } from "@/lib/asset-url";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { fmtDate } from "@/lib/school";

export function NewsGrid({ linkTo = "public" }: { linkTo?: "public" | "student" }) {
  const { data, isLoading } = useQuery({
    queryKey: ["public-news", "all"],
    queryFn: async () => (await supabase.from("news").select("id, title, description, header_image_url, published_at").eq("status", "published").order("published_at", { ascending: false })).data ?? [],
  });
  if (isLoading) return <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-72 animate-pulse rounded bg-muted" />)}</div>;
  if (!data?.length) return <div className="card-surface px-6 py-16 text-center"><h3 className="text-lg font-semibold">No news yet</h3><p className="mt-1 text-sm text-muted-foreground">Published school news will appear here.</p></div>;
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {data.map((n) => (
        <Link key={n.id} to={(linkTo === "student" ? "/app/student/news/$id" : "/news/$id") as any} params={{ id: n.id } as any} className="group card-surface overflow-hidden">
          <div className="aspect-[16/9] bg-muted">{n.header_image_url && <img src={assetUrl(n.header_image_url)} alt="" className="h-full w-full object-cover" loading="lazy" />}</div>
          <div className="p-5">
            <time className="text-xs uppercase tracking-wider text-muted-foreground">{fmtDate(n.published_at)}</time>
            <h3 className="mt-2 text-lg font-semibold group-hover:text-primary">{n.title}</h3>
            <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{n.description}</p>
            <span className="mt-4 inline-block text-sm font-semibold text-primary">Read more</span>
          </div>
        </Link>
      ))}
    </div>
  );
}

