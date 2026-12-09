import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { Download, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { RoleGate } from "@/components/app/AppShell";
import { EmptyState, FilterToolbar, PageHeader, portalHead } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { StaffBulkJob, StaffCardItem } from "@/components/app/StaffIdCard";
import { DEPARTMENTS, deptLabel } from "@/lib/school";
import { filterStaffCards, staffCardsQuery, type StaffCard } from "@/lib/staff-card";
import { meQuery, useMe } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/app/staff-id-cards")({
  staticData: { sitemap: false },
  head: () => portalHead("Staff ID Cards", "Preview and download staff ID cards by department."),
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    if (me?.primaryRole === "admin" || me?.primaryRole === "headmaster") await context.queryClient.ensureQueryData(staffCardsQuery);
  },
  component: () => <RoleGate roles={["admin", "headmaster"]} module="teachers"><StaffIdCards /></RoleGate>,
});

const PAGE = 12;

function StaffIdCards() {
  const { data: me } = useMe();
  // The database already limits a headmaster to their own card and their department's teachers.
  const { data } = useSuspenseQuery(staffCardsQuery);
  const isAdmin = me?.primaryRole === "admin";
  const [dept, setDept] = useState("all");
  const [search, setSearch] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [queue, setQueue] = useState<StaffCard[]>([]);
  const [total, setTotal] = useState(0);
  const rows = useMemo(() => filterStaffCards(data, isAdmin ? dept : "all", search), [data, dept, isAdmin, search]);
  useEffect(() => { setShown(PAGE); }, [dept, search]);

  const busy = queue.length > 0;
  const current = queue[0];
  const startAll = () => { setTotal(rows.length); setQueue(rows); };
  const next = (ok: boolean) => {
    if (!ok) { toast.error("Could not create one of the PDFs. The download was stopped."); setQueue([]); return; }
    if (queue.length === 1) toast.success(total === 1 ? "1 ID card downloaded" : `${total} ID cards downloaded`);
    setQueue((q) => q.slice(1));
  };

  return (
    <div>
      <PageHeader title="Staff ID Cards" subtitle={isAdmin ? "ID cards of every administrator, headmaster and teacher" : `ID cards of ${me?.headmasterDepartment ? deptLabel(me.headmasterDepartment) : "your department"} staff`}
        actions={<div className="flex flex-wrap items-center gap-2">
          {busy && <Button variant="outline" onClick={() => setQueue([])}>Stop</Button>}
          <Button onClick={startAll} disabled={busy || !rows.length}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}{busy ? `Downloading ${total - queue.length + 1} of ${total}` : `Download all (${rows.length})`}</Button>
        </div>} />
      <FilterToolbar search={<div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pl-9" aria-label="Search staff" placeholder="Name or ID number" value={search} onChange={(e) => setSearch(e.target.value)} /></div>}>
        {isAdmin && <Select value={dept} onValueChange={setDept}><SelectTrigger aria-label="Department" className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All departments</SelectItem>{DEPARTMENTS.map((d) => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}</SelectContent></Select>}
        <span className="text-sm text-muted-foreground">{rows.length} staff</span>
      </FilterToolbar>
      <p className="mb-4 text-sm text-muted-foreground">Each PDF is an A4 page with the front and back side by side at real ID card size. “Download all” saves one PDF per staff member — allow multiple downloads if your browser asks.</p>
      {!rows.length ? <EmptyState title="No staff match these filters" /> : (
        <div className="grid gap-4 2xl:grid-cols-2">{rows.slice(0, shown).map((r) => <StaffCardItem key={r.user_id} card={r} disabled={busy} />)}</div>
      )}
      {shown < rows.length && <div className="mt-6 text-center"><Button variant="outline" onClick={() => setShown((n) => n + PAGE * 2)}>Show more ({rows.length - shown} left)</Button></div>}
      {current && <StaffBulkJob key={current.user_id} card={current} onDone={next} />}
    </div>
  );
}
