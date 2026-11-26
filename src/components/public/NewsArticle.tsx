import { assetUrl } from "@/lib/asset-url";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { RichContent } from "@/components/editor/RichContent";
import { fmtDate } from "@/lib/school";

export function NewsArticle({ id }: { id: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ["news", id],
    queryFn: async () => (await supabase.from("news").select("*").eq("id", id).eq("status", "published").maybeSingle()).data,
  });
  if (isLoading) return <div className="mx-auto max-w-4xl px-4 py-16"><div className="h-80 animate-pulse rounded bg-muted" /></div>;
  if (!data) return <div className="mx-auto max-w-3xl px-4 py-24 text-center"><h1 className="text-2xl font-semibold">Article not found</h1><p className="mt-2 text-muted-foreground">It may have been removed or unpublished.</p></div>;
  return (
    <article>
      {data.header_image_url && <div className="aspect-[21/9] max-h-[520px] w-full overflow-hidden bg-muted"><img src={assetUrl(data.header_image_url)} alt="" className="h-full w-full object-cover" /></div>}
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <time className="text-sm uppercase tracking-wider text-muted-foreground">{fmtDate(data.published_at)}</time>
        <h1 className="mt-3 text-3xl font-semibold sm:text-5xl">{data.title}</h1>
        {data.description && <p className="mt-4 text-lg text-muted-foreground">{data.description}</p>}
        <div className="rule-gold my-8" />
        <RichContent id={data.id} html={data.content_html} />
      </div>
    </article>
  );
}

