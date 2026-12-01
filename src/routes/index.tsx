import { assetUrl } from "@/lib/asset-url";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PublicLayout, PortalLink, useSignedIn } from "@/components/public/PublicLayout";
import { Button } from "@/components/ui/button";
import { SCHOOL_NAME, SCHOOL_NAME_AR, fmtDate } from "@/lib/school";
import { cn } from "@/lib/utils";
import schoolEntrance from "@/assets/school-entrance.png.asset.json";
import { SchoolStory } from "@/components/public/SchoolStory";

export const Route = createFileRoute("/")({
  staticData: { sitemap: true },
  head: () => ({ links: [{ rel: "canonical", href: "https://albanikatsina.lovable.app" }],
    meta: [{ property: "og:url", content: "https://albanikatsina.lovable.app" },
      { title: "Albani Katsina - islamic and Quran memorization school." },
      {
        name: "description",
        content: `Albani Katsina_مدرسة محمد ناصر الدين الألباني الإسلامية وتحفيظ القرآن

The home of Quran and Sunnah.

Islamic knowledge, Qur'an memorisation and supporting academic lessons — taught with discipline, care and sincerity.`,
      },
      { property: "og:title", content: "Albani Katsina - islamic and Quran memorization school." },
      {
        property: "og:description",
        content: `Albani Katsina_مدرسة محمد ناصر الدين الألباني الإسلامية وتحفيظ القرآن

The home of Quran and Sunnah.

Islamic knowledge, Qur'an memorisation and supporting academic lessons — taught with discipline, care and sincerity.`,
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: assetUrl(schoolEntrance.url) },
      { name: "twitter:image", content: assetUrl(schoolEntrance.url) },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

function Hero() {
  const { data: slides } = useQuery({
    queryKey: ["hero-slides"],
    queryFn: async () => (await supabase.from("hero_slides").select("*").eq("published", true).order("sort_order").order("created_at")).data ?? [],
  });
  const photographs = [{ id: "school-entrance", image_url: schoolEntrance.url, caption: "The entrance to Albani Katsina Islamic School and Qur'an Memorisation" }, ...(slides ?? [])];
  const [i, setI] = useState(0);
  const signedIn = useSignedIn();
  const n = photographs.length;
  useEffect(() => {
    if (n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % n), 7000);
    return () => clearInterval(t);
  }, [n, i]);
  return (
    <section className="school-home-hero relative isolate overflow-hidden bg-ink text-ink-foreground">
      <div className="school-home-photograph relative">
        {photographs.map((s, idx) => (
          <img key={s.id} src={assetUrl(s.image_url)} alt={s.caption || SCHOOL_NAME} fetchPriority={idx === 0 ? "high" : "auto"}
            width={1708} height={800}
            className={cn("school-home-photo transition-opacity duration-1000", idx === 0 ? "relative" : "absolute inset-0", idx === i ? "opacity-100" : "opacity-0")} />
        ))}
      </div>
      <div className="school-home-welcome px-5 py-10 sm:px-8">
        <h1 className="text-4xl font-semibold leading-tight sm:text-5xl">{SCHOOL_NAME}</h1>
        <p dir="rtl" lang="ar" className="mt-4 font-arabic text-2xl leading-relaxed text-gold sm:text-3xl">{SCHOOL_NAME_AR}</p>
        <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink-foreground/90">Islamic knowledge, Qur'an memorisation and supporting academic lessons — taught with discipline, care and sincerity.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg" className="bg-gold text-ink hover:bg-gold/90">
            <PortalLink tab="student" signedIn={signedIn}>Explore <ArrowRight className="h-4 w-4" /></PortalLink>
          </Button>
          <Button asChild size="lg" variant="outline" className="border-ink-foreground/40 bg-transparent text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground"><Link to="/about">About the school</Link></Button>
        </div>
        {n > 1 && (
          <div className="mt-10 flex items-center gap-3">
            <Button variant="outline" size="icon" aria-label="Previous slide" onClick={() => setI((i - 1 + n) % n)} className="border-ink-foreground/30 bg-transparent hover:bg-ink-foreground/10"><ChevronLeft className="h-4 w-4" /></Button>
            <p className="text-sm text-ink-foreground/80">{i + 1} / {n}</p>
            <Button variant="outline" size="icon" aria-label="Next slide" onClick={() => setI((i + 1) % n)} className="border-ink-foreground/30 bg-transparent hover:bg-ink-foreground/10"><ChevronRight className="h-4 w-4" /></Button>
          </div>
        )}
      </div>
    </section>
  );
}

function NewsCarousel() {
  const { data: news, isLoading } = useQuery({
    queryKey: ["public-news", "home"],
    queryFn: async () => (await supabase.from("news").select("id, title, description, header_image_url, published_at").eq("status", "published").order("published_at", { ascending: false }).limit(8)).data ?? [],
  });
  const [ref, api] = useEmblaCarousel({ loop: true, align: "start" });
  const [sel, setSel] = useState(0);
  const paused = useRef(false);
  const resumeTimer = useRef<number | null>(null);
  const pause = useCallback(() => {
    paused.current = true;
    if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(() => { paused.current = false; }, 8000);
  }, []);
  useEffect(() => {
    if (!api) return;
    const on = () => setSel(api.selectedScrollSnap());
    api.on("select", on); api.on("pointerDown", pause); on();
    const t = setInterval(() => { if (!paused.current) api.scrollNext(); }, 4000);
    return () => { clearInterval(t); api.off("select", on); api.off("pointerDown", pause); };
  }, [api, pause]);

  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase text-primary">Latest</p><h2 className="mt-2 text-3xl font-semibold">School news</h2><p lang="ar" dir="rtl" className="mt-3 font-arabic text-2xl text-primary">أخبار المدرسة</p></div>
        <Link to="/news" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">View all news <ArrowRight className="h-4 w-4" /></Link>
      </div>
      {isLoading ? <div className="h-80 animate-pulse rounded-md bg-muted" /> : !news?.length ? (
        <div className="card-surface px-6 py-16 text-center"><h3 className="text-lg font-semibold">No news published yet</h3><p className="mt-1 text-sm text-muted-foreground">School announcements will appear here once they are published.</p></div>
      ) : (
        <>
          <div className="overflow-hidden rounded-md" ref={ref}>
            <div className="flex">
              {news.map((n) => (
                <Link key={n.id} to="/news/$id" params={{ id: n.id }} className="group min-w-0 shrink-0 grow-0 basis-full">
                  <article className="grid overflow-hidden border border-border bg-card md:grid-cols-5">
                    <div className="aspect-[16/9] bg-muted md:col-span-3 md:aspect-auto md:h-96">
                      {n.header_image_url && <img src={assetUrl(n.header_image_url)} alt="" className="h-full w-full object-cover" />}
                    </div>
                    <div className="flex flex-col justify-center p-8 md:col-span-2">
                      <time className="text-xs uppercase tracking-wider text-muted-foreground">{fmtDate(n.published_at)}</time>
                      <h3 className="mt-3 text-2xl font-semibold group-hover:text-primary">{n.title}</h3>
                      <p className="mt-3 line-clamp-4 text-muted-foreground">{n.description}</p>
                      <span className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-primary">Read article <ArrowRight className="h-4 w-4" /></span>
                    </div>
                  </article>
                </Link>
              ))}
            </div>
          </div>
          {news.length > 1 && (
            <div className="mt-5 flex justify-center gap-2">
              {(() => { const total = news.length; if (total <= 4) return news.map((n, idx) => ({ n, idx })); const pos = sel >= total - 1 ? 3 : Math.min(sel, 2); const start = sel - pos; return news.slice(start, start + 4).map((n, i) => ({ n, idx: start + i })); })().map(({ n, idx }) => <button key={n.id} aria-label={`Go to news ${idx + 1}`} onClick={() => { pause(); api?.scrollTo(idx); }} className={cn("h-2 rounded-full transition-all", idx === sel ? "w-8 bg-primary" : "w-2 bg-border hover:bg-muted-foreground")} />)}
            </div>
          )}
        </>
      )}
    </section>
  );
}

function Home() {
  return (
    <div className="school-home"><PublicLayout>
      <Hero />
      <SchoolStory />
      <NewsCarousel />
    </PublicLayout></div>
  );
}
