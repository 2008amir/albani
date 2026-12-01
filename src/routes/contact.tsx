import { createFileRoute } from "@tanstack/react-router";
import { PublicLayout, PageIntro } from "@/components/public/PublicLayout";
import { ContactList } from "@/components/public/ContactList";

export const Route = createFileRoute("/contact")({
  staticData: { sitemap: true },
  head: () => ({ links: [{ rel: "canonical", href: "https://albanikatsina.lovable.app/contact" }], meta: [{ property: "og:url", content: "https://albanikatsina.lovable.app/contact" },
    { title: "Contact — Albani Katsina" }, { name: "description", content: "Phone, email and social media contacts for Albani Katsina." },
    { property: "og:title", content: "Contact — Albani Katsina" }, { property: "og:description", content: "Phone, email and social media contacts for Albani Katsina." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: () => (
    <PublicLayout>
      <PageIntro eyebrow="Contact" title="Get in touch" body="Reach the school administration through any of the channels below." />
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6"><ContactList /></div>
    </PublicLayout>
  ),
});
