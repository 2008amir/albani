import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout, PageIntro } from "@/components/public/PublicLayout";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { assetUrl } from "@/lib/asset-url";

export const Route = createFileRoute("/gallery")({
  head: () => ({ meta: [
    { title: "Photo Gallery — Albani Katsina" }, { name: "description", content: "Photographs of school life at Albani Katsina." },
    { property: "og:title", content: "Photo Gallery — Albani Katsina" }, { property: "og:description", content: "Photographs of school life at Albani Katsina." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Gallery,
});

function Gallery() {
  const { data, isLoading } = useQuery({ queryKey: ["public-gallery"], queryFn: async () => (await supabase.from("gallery").select("*").eq("published", true).order("created_at", { ascending: false })).data ?? [] });
  const [open, setOpen] = useState<number | null>(null);
  const item = open !== null ? data?.[open] : null;
  const changePhoto = (direction: number) => {
    if (!data?.length) return;
    setOpen((current) => current === null ? 0 : (current + direction + data.length) % data.length);
  };
  return (
    <PublicLayout>
      <PageIntro eyebrow="Explore" title="Photo gallery" />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        {isLoading ? <div className="grid grid-cols-1 gap-3 md:grid-cols-3">{[...Array(6)].map((_, i) => <div key={i} className="aspect-square animate-pulse rounded bg-muted" />)}</div>
          : !data?.length ? <div className="card-surface px-6 py-16 text-center"><h3 className="text-lg font-semibold">No photos yet</h3><p className="text-sm text-muted-foreground">Published photographs will appear here.</p></div>
          : <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {data.map((g, idx) => (
                <figure key={g.id} className="overflow-hidden rounded border border-border bg-card">
                  <Button variant="ghost" onClick={() => setOpen(idx)} aria-label={`View ${g.caption.split("\n")[0]}`} className="group block aspect-[3/4] h-auto w-full overflow-hidden rounded-none p-0">
                    <img src={assetUrl(g.image_url)} alt={g.caption.split("\n")[0]} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  </Button>
                  <figcaption className="p-3"><h2 className="text-[1.3125rem] font-semibold">{g.caption.split("\n")[0]}</h2>{g.caption.includes("\n") && <p lang="ar" dir="rtl" className="mt-2 font-arabic text-[1.6875rem] text-primary">{g.caption.split("\n").slice(1).join("\n")}</p>}</figcaption>
                </figure>
              ))}
            </div>}
      </div>
      <Dialog open={!!item} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-5xl border-none bg-ink p-2 text-ink-foreground">
          <DialogTitle className="sr-only">{item?.caption.split("\n")[0] || "Photo"}</DialogTitle>
          {item && <img src={assetUrl(item.image_url)} alt={item.caption.split("\n")[0]} className="max-h-[70vh] w-full object-contain" />}
          <div className="flex items-center justify-between px-2 pb-1">
            <Button variant="ghost" size="icon" aria-label="Previous" onClick={() => changePhoto(-1)}><ChevronLeft /></Button>
            <div className="min-w-0 px-2 text-center"><p className="text-[1.3125rem]">{item?.caption.split("\n")[0]}</p>{item?.caption.includes("\n") && <p lang="ar" dir="rtl" className="mt-1 font-arabic text-[1.6875rem]">{item.caption.split("\n").slice(1).join("\n")}</p>}</div>
            <Button variant="ghost" size="icon" aria-label="Next" onClick={() => changePhoto(1)}><ChevronRight /></Button>
          </div>
        </DialogContent>
      </Dialog>
    </PublicLayout>
  );
}
