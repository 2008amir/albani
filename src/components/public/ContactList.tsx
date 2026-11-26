import { Mail, Phone, MapPin, MessageCircle, Send, Facebook, Instagram, AtSign, Music2 } from "lucide-react";
import { usePublicContacts } from "@/components/public/PublicLayout";
import { contactHref, CONTACT_TYPES } from "@/lib/school";

const ICON: Record<string, any> = { email: Mail, phone: Phone, address: MapPin, whatsapp: MessageCircle, telegram: Send, facebook: Facebook, instagram: Instagram, x: AtSign, tiktok: Music2 };

export function ContactList() {
  const { data, isLoading } = usePublicContacts();
  if (isLoading) return <div className="h-40 animate-pulse rounded bg-muted" />;
  if (!data?.length) return <div className="card-surface px-6 py-16 text-center"><h3 className="text-lg font-semibold">Contact details coming soon</h3></div>;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {data.map((c) => {
        const Icon = ICON[c.contact_type] ?? Mail;
        const href = contactHref(c.contact_type, c.info);
        return (
          <div key={c.id} className="card-surface flex items-start gap-4 p-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground"><Icon className="h-4 w-4" /></span>
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{CONTACT_TYPES.find((t) => t.value === c.contact_type)?.label}</p>
              {href ? <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="break-words font-medium text-primary hover:underline">{c.label || c.info}</a> : <p className="break-words font-medium">{c.label || c.info}</p>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
