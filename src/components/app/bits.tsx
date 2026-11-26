import type { ReactNode } from "react";
import { Loader2, Inbox, AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="portal-page-header mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function FilterToolbar({ search, children }: { search?: ReactNode; children: ReactNode }) {
  return (
    <div className="portal-filters mb-5">
      {search && <div className="portal-search">{search}</div>}
      <div className="portal-filter-row" aria-label="Search and filters">{children}</div>
    </div>
  );
}

export function portalHead(title: string, description: string) {
  return { meta: [
    { title: `${title} — Albani Katsina` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} — Albani Katsina` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] };
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex min-h-56 flex-col items-center justify-center border-y border-dashed border-border px-6 py-12 text-center">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-md bg-accent text-accent-foreground"><Inbox className="h-5 w-5" /></div>
      <h3 className="text-lg font-semibold">{title}</h3>
      {body && <p className="mt-1 max-w-md text-sm text-muted-foreground">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return <div className="flex items-center gap-2 py-10 text-sm text-muted-foreground justify-center"><Loader2 className="h-4 w-4 animate-spin" />{label}</div>;
}

export function ErrorState({ error }: { error: unknown }) {
  return (
    <div className="flex items-start gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{error instanceof Error ? error.message : (error as any)?.message ?? "Something went wrong"}</span>
    </div>
  );
}

const STATUS: Record<string, string> = {
  active: "bg-success/15 text-success border-success/30",
  verified: "bg-success/15 text-success border-success/30",
  published: "bg-success/15 text-success border-success/30",
  approved: "bg-success/15 text-success border-success/30",
  resolved: "bg-success/15 text-success border-success/30",
  paid: "bg-success/15 text-success border-success/30",
  submitted: "bg-chart-3/15 text-chart-3 border-chart-3/30",
  reviewed: "bg-chart-3/15 text-chart-3 border-chart-3/30",
  awaiting: "bg-warning/20 text-warning-foreground border-warning/40",
  draft: "bg-muted text-muted-foreground border-border",
  open: "bg-warning/20 text-warning-foreground border-warning/40",
  new: "bg-warning/20 text-warning-foreground border-warning/40",
  due: "bg-warning/20 text-warning-foreground border-warning/40",
  returned: "bg-destructive/10 text-destructive border-destructive/30",
  suspended: "bg-destructive/10 text-destructive border-destructive/30",
  not_received: "bg-destructive/10 text-destructive border-destructive/30",
  overdue: "bg-destructive/10 text-destructive border-destructive/30",
  unpaid: "bg-destructive/10 text-destructive border-destructive/30",
  graduated: "bg-gold/20 text-foreground border-gold/40",
  archived: "bg-muted text-muted-foreground border-border",
  not_started: "bg-muted text-muted-foreground border-border",
};
const LABEL: Record<string, string> = { not_received: "Not received", awaiting: "Awaiting verification", not_started: "Not started", returned: "Returned for correction" };
export function StatusBadge({ status }: { status: string }) {
  return <Badge variant="outline" className={cn("font-medium capitalize", STATUS[status])}>{LABEL[status] ?? status.replace(/_/g, " ")}</Badge>;
}

export function Confirm({ trigger, title, body, confirmLabel = "Confirm", onConfirm, destructive }: {
  trigger: ReactNode; title: string; body?: string; confirmLabel?: string; onConfirm: () => void; destructive?: boolean;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {body && <AlertDialogDescription>{body}</AlertDialogDescription>}
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className={destructive ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : undefined}>{confirmLabel}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function TableWrap({ children }: { children: ReactNode }) {
  return <div className="portal-table card-surface overflow-x-auto">{children}</div>;
}

export function errMsg(e: unknown) {
  return e instanceof Error ? e.message : (e as any)?.message ?? "Something went wrong";
}
