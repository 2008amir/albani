import { assetUrl } from "@/lib/asset-url";
import { Link } from "@tanstack/react-router";
import type React from "react";
import { useEffect, useState, type ReactNode } from "react";
import { ChevronDown, Menu, X, Loader2, Mail, Phone, MapPin, MessageCircle, Send, Facebook, Instagram, AtSign, Music2, type LucideIcon } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { SCHOOL_NAME, SCHOOL_NAME_AR, contactHref, CONTACT_TYPES } from "@/lib/school";
import schoolLogo from "@/assets/school-logo.png.asset.json";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  { to: "/news", label: "News" },
] as const;
const EXPLORE = [
  { to: "/gallery", label: "Photo Gallery" },
  { to: "/staff", label: "Staff Directory" },
  { to: "/programmes", label: "Programmes" },
] as const;

const CONTACT_ICONS: Record<string, LucideIcon> = {
  email: Mail, phone: Phone, address: MapPin, whatsapp: MessageCircle,
  telegram: Send, facebook: Facebook, instagram: Instagram, x: AtSign, tiktok: Music2,
};

export function Brand({ light }: { light?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-3">
      <img src={assetUrl(schoolLogo.url)} alt="Albani Katsina school logo" width={48} height={48} className="h-12 w-12 shrink-0 rounded-full object-contain" />
      <span className="leading-tight">
        <span className={`block font-serif text-lg font-semibold ${light ? "text-ink-foreground" : "text-foreground"}`}>{SCHOOL_NAME}</span>
        <span dir="rtl" lang="ar" className={`block font-arabic text-[11px] leading-snug sm:text-[13px] ${light ? "text-ink-foreground/75" : "text-muted-foreground"}`}>{SCHOOL_NAME_AR}</span>
      </span>
    </Link>
  );
}

export function useSignedIn() {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(!!data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setSignedIn(!!session));
    return () => data.subscription.unsubscribe();
  }, []);
  return signedIn;
}

export function PortalLink({ tab, signedIn, children, ...rest }: { tab: "staff" | "student"; signedIn: boolean; children: ReactNode } & Omit<React.ComponentProps<"a">, "href" | "children">) {
  return signedIn ? <Link to="/app" {...rest}>{children}</Link> : <Link to="/login" search={{ tab }} {...rest}>{children}</Link>;
}

export function PublicHeader({ back }: { back?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [exploreOpen, setExploreOpen] = useState(false);
  const closeMenu = () => { setOpen(false); setExploreOpen(false); };
  const signedIn = useSignedIn();
  const link = "text-sm font-medium text-foreground/80 hover:text-primary transition-colors";
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">{back}<Brand /></div>
        <nav className="hidden items-center gap-7 md:flex">
          {NAV.map((n) => <Link key={n.to} to={n.to} className={link} activeProps={{ className: "text-primary" }} activeOptions={{ exact: n.to === "/" }}>{n.label}</Link>)}
          <DropdownMenu>
            <DropdownMenuTrigger className={`${link} inline-flex items-center gap-1 outline-none`}>Explore all <ChevronDown className="h-3.5 w-3.5" /></DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {EXPLORE.map((e) => <DropdownMenuItem key={e.to} asChild><Link to={e.to}>{e.label}</Link></DropdownMenuItem>)}
            </DropdownMenuContent>
          </DropdownMenu>
          <Link to="/contact" className={link} activeProps={{ className: "text-primary" }}>Contact</Link>
          {!signedIn && <PortalLink tab="staff" signedIn={signedIn} className={link}>Staff login</PortalLink>}
          <Button asChild size="sm"><PortalLink tab="student" signedIn={signedIn}>{signedIn ? "My panel" : "Student login"}</PortalLink></Button>
        </nav>
        <Button variant="ghost" size="icon" className="md:hidden" onClick={() => { setOpen(!open); setExploreOpen(false); }} aria-label="Menu" aria-expanded={open}>{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</Button>
      </div>
      {open && (
        <div className="pattern-geo border-t border-ink-foreground/10 px-4 py-3 text-ink-foreground md:hidden">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} onClick={closeMenu} className="block py-2 text-sm font-medium hover:text-gold">{n.label}</Link>
          ))}
          <Button variant="ghost" className="w-full justify-between px-0 text-ink-foreground hover:bg-ink-foreground/10 hover:text-gold" onClick={() => setExploreOpen(!exploreOpen)} aria-expanded={exploreOpen} aria-controls="mobile-explore-links">
            Explore all <ChevronDown className={`h-4 w-4 transition-transform ${exploreOpen ? "rotate-180" : ""}`} />
          </Button>
          {exploreOpen && <div id="mobile-explore-links" className="border-l border-ink-foreground/20 pl-4">
            {EXPLORE.map((n) => <Link key={n.to} to={n.to} onClick={closeMenu} className="block py-2 text-sm font-medium hover:text-gold">{n.label}</Link>)}
          </div>}
          <Link to="/contact" onClick={closeMenu} className="block py-2 text-sm font-medium hover:text-gold">Contact</Link>
          <Button asChild size="sm" className="mt-2 w-full"><PortalLink tab="student" signedIn={signedIn} onClick={closeMenu}>{signedIn ? "My panel" : "Student login"}</PortalLink></Button>
          {!signedIn && <Button asChild size="sm" variant="outline" className="mt-2 w-full border-ink-foreground/30 bg-transparent text-ink-foreground hover:bg-ink-foreground/10 hover:text-gold"><PortalLink tab="staff" signedIn={signedIn} onClick={closeMenu}>{signedIn ? "My panel" : "Staff login"}</PortalLink></Button>}
        </div>
      )}
    </header>
  );
}

const suggestionSchema = z.object({
  full_name: z.string().trim().min(2, "Enter your full name").max(100),
  email: z.string().trim().email("Enter a valid email").max(255),
  body: z.string().trim().min(5, "Write at least a few words").max(3000),
});

const footInput = "bg-ink-foreground/5 border-ink-foreground/20 text-ink-foreground placeholder:text-ink-foreground/50";

function SuggestionForm() {
  const [form, setForm] = useState({ full_name: "", email: "", body: "", website: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.website) return; // honeypot for bots
    const parsed = suggestionSchema.safeParse(form);
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? "Check the form"); return; }
    setBusy(true);
    const { error } = await supabase.from("suggestions").insert(parsed.data);
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    setDone(true);
    setForm({ full_name: "", email: "", body: "", website: "" });
    toast.success("Thank you — your suggestion has been received.");
  };
  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Input aria-label="Full name" placeholder="Full name" value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className={footInput} />
        <Input aria-label="Email" type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={footInput} />
      </div>
      <input tabIndex={-1} autoComplete="off" className="hidden" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} aria-hidden />
      <Textarea aria-label="Suggestion" rows={4} placeholder="Your suggestion" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} className={footInput} />
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={busy} className="bg-gold text-ink hover:bg-gold/90">{busy && <Loader2 className="h-4 w-4 animate-spin" />}Send suggestion</Button>
        {done && <span className="text-sm text-ink-foreground/80">Received. Thank you.</span>}
      </div>
    </form>
  );
}

export function usePublicContacts() {
  return useQuery({
    queryKey: ["public-contacts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("contacts").select("*").eq("published", true).order("sort_order").order("created_at");
      if (error) throw error;
      return data;
    },
  });
}

export function PublicFooter() {
  const signedIn = useSignedIn();
  const { data: contacts } = usePublicContacts();
  return (
    <footer className="pattern-geo text-ink-foreground">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2">
        <div>
          <h2 className="text-2xl font-semibold">Share a suggestion</h2>
          <div className="rule-gold my-3" />
          <p className="mb-5 max-w-md text-sm text-ink-foreground/75">Parents, students and friends of the school are welcome to send ideas and feedback to the administration.</p>
          <SuggestionForm />
        </div>
        <div className="lg:pl-10">
          <Brand light />
          <p dir="rtl" lang="ar" className="mt-6 font-arabic text-xl text-ink-foreground/85">{SCHOOL_NAME_AR}</p>
          <nav className="mt-10">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Quick links</p>
            <div className="rule-gold my-3" />
            <ul className="flex flex-col gap-4 text-sm text-ink-foreground/75">
              {NAV.map((n) => <li key={n.to}><Link to={n.to} className="hover:text-gold">{n.label}</Link></li>)}
              <li className="pt-1">
                <p className="font-semibold text-gold">Explore</p>
                <ul className="mt-3 flex flex-col gap-3 border-l border-ink-foreground/20 pl-4">
                  {EXPLORE.map((e) => <li key={e.to}><Link to={e.to} className="hover:text-gold">{e.label}</Link></li>)}
                </ul>
              </li>
              <li><Link to="/contact" className="hover:text-gold">Contact</Link></li>
              <li><PortalLink tab="staff" signedIn={signedIn} className="hover:text-gold">Staff</PortalLink></li>
              <li><PortalLink tab="student" signedIn={signedIn} className="hover:text-gold">Student</PortalLink></li>
            </ul>
          </nav>
          <section className="mt-10" aria-labelledby="footer-contact-heading">
            <h2 id="footer-contact-heading" className="text-xs font-semibold uppercase tracking-[0.2em] text-gold">Contact</h2>
            <div className="rule-gold my-3" />
            <ul className="space-y-4 text-sm text-ink-foreground/75">
              {(contacts ?? []).map((c) => {
                const href = contactHref(c.contact_type, c.info);
                const label = CONTACT_TYPES.find((t) => t.value === c.contact_type)?.label ?? c.contact_type;
                const content = <><span className="text-gold">{label}:</span> <span className="break-words">{c.label || c.info}</span></>;
                return <li key={c.id} className="min-w-0">
                  {href ? <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="hover:text-gold hover:underline">{content}</a> : <span>{content}</span>}
                </li>;
              })}
            </ul>
          </section>
        </div>
      </div>
      <div className="border-t border-ink-foreground/10 px-4 py-5 text-center text-xs text-ink-foreground/55">
        <p>© {new Date().getFullYear()} Albani Katsina - <span lang="ar" dir="rtl" className="font-arabic text-sm">مدرسة محمد ناصر الدين الألباني الإسلامية وتحفيظ القرآن</span></p>
        {!!contacts?.length && <ul className="mt-3 flex flex-wrap items-center justify-center gap-4">
          {contacts.map((c) => {
            const href = contactHref(c.contact_type, c.info);
            const label = CONTACT_TYPES.find((t) => t.value === c.contact_type)?.label ?? c.contact_type;
            const Icon = CONTACT_ICONS[c.contact_type] ?? Mail;
            const icon = <Icon className="h-5 w-5 text-gold" aria-hidden="true" />;
            return <li key={c.id}>{href ? <a href={href} aria-label={`${label}: ${c.label || c.info}`} title={label} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="inline-flex rounded-full p-1.5 hover:bg-ink-foreground/10">{icon}</a> : <span title={label} className="inline-flex p-1.5">{icon}</span>}</li>;
          })}
        </ul>}
      </div>
    </footer>
  );
}

export function PublicLayout({ children, back }: { children: ReactNode; back?: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader back={back} />
      <main className="flex-1">{children}</main>
      <PublicFooter />
    </div>
  );
}

export function PageIntro({ eyebrow, title, body }: { eyebrow?: string; title: string; body?: string }) {
  return (
    <section className="border-b border-border bg-secondary/50">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        {eyebrow && <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">{eyebrow}</p>}
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">{title}</h1>
        <div className="rule-gold mt-4" />
        {body && <p className="mt-4 max-w-2xl text-muted-foreground">{body}</p>}
      </div>
    </section>
  );
}
