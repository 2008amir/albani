import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { Download, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { EmptyState, FilterToolbar, PageHeader, portalHead } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CARD_H, CARD_W, IdCardBack, IdCardFront, useStudentQrUrl } from "@/components/app/StudentIdCard";
import { exportIdCardA4 } from "@/lib/pdf-export";
import { DEPARTMENTS, deptLabel, studentName } from "@/lib/school";
import { studentQrUrl } from "@/lib/student-qr";
import { meQuery, useMe } from "@/lib/me";

// Row-level security already limits a headmaster to their own department's students.
const idCardsQuery = queryOptions({
  queryKey: ["id-cards"],
  queryFn: async () => {
    const getPage = async (offset: number) => {
      const { data, error } = await supabase.from("students")
        .select("id, reg_no, first_name, second_name, other_name, department, academic_year_id, enrolled_at, photo_path, academic_years(name), student_forms(guardian_name, guardian_phone, guardian_address)")
        .neq("status", "graduated").order("reg_no").range(offset, offset + 999);
      if (error) throw error;
      return data ?? [];
    };
    const rows = await getPage(0);
    let last = rows.length;
    while (last === 1000) { const next = await getPage(rows.length); last = next.length; rows.push(...next); }
    return rows;
  },
});
type CardRow = Awaited<ReturnType<NonNullable<typeof idCardsQuery.queryFn>>>[number];
const guardianOf = (r: CardRow) => (Array.isArray(r.student_forms) ? r.student_forms[0] : r.student_forms) ?? null;

export const Route = createFileRoute("/_authenticated/app/id-cards")({
  staticData: { sitemap: false },
  head: () => portalHead("Student ID Cards", "Preview and download student ID cards by department and class."),
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    if (me?.primaryRole === "admin" || me?.primaryRole === "headmaster") await context.queryClient.ensureQueryData(idCardsQuery);
  },
  component: () => <RoleGate roles={["admin", "headmaster"]} module="students"><IdCards /></RoleGate>,
});

const PAGE = 12;

function IdCards() {
  const { data: me } = useMe();
  const { data } = useSuspenseQuery(idCardsQuery);
  const isAdmin = me?.primaryRole === "admin";
  const [dept, setDept] = useState("all");
  const [year, setYear] = useState("all");
  const [search, setSearch] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [queue, setQueue] = useState<CardRow[]>([]);
  const [total, setTotal] = useState(0);

  const scoped = useMemo(() => data.filter((r) => isAdmin ? dept === "all" || r.department === dept : !me?.headmasterDepartment || r.department === me.headmasterDepartment), [data, dept, isAdmin, me?.headmasterDepartment]);
  const classes = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of scoped) if (r.academic_year_id) m.set(r.academic_year_id, `${r.academic_years?.name ?? "—"}${isAdmin && dept === "all" ? ` · ${deptLabel(r.department)}` : ""}`);
    return [...m].sort((a, b) => a[1].localeCompare(b[1]));
  }, [scoped, isAdmin, dept]);
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scoped.filter((r) => (year === "all" || r.academic_year_id === year) && (!q || `${studentName(r)} ${r.reg_no}`.toLowerCase().includes(q)));
  }, [scoped, year, search]);
  useEffect(() => { setShown(PAGE); }, [dept, year, search]);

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
      <PageHeader title="Student ID Cards" subtitle={isAdmin ? "All departments" : me?.headmasterDepartment ? `${deptLabel(me.headmasterDepartment)} department` : "Your department"}
        actions={<div className="flex flex-wrap items-center gap-2">
          {busy && <Button variant="outline" onClick={() => setQueue([])}>Stop</Button>}
          <Button onClick={startAll} disabled={busy || !rows.length}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}{busy ? `Downloading ${total - queue.length + 1} of ${total}` : `Download all (${rows.length})`}</Button>
        </div>} />
      <FilterToolbar search={<div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pl-9" aria-label="Search students" placeholder="Name or registration number" value={search} onChange={(e) => setSearch(e.target.value)} /></div>}>
        {isAdmin && <Select value={dept} onValueChange={(v) => { setDept(v); setYear("all"); }}><SelectTrigger aria-label="Department" className="w-44"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All departments</SelectItem>{DEPARTMENTS.map((d) => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}</SelectContent></Select>}
        <Select value={year} onValueChange={setYear}><SelectTrigger aria-label="Class" className="w-52"><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All classes</SelectItem>{classes.map(([id, name]) => <SelectItem key={id} value={id}>{name}</SelectItem>)}</SelectContent></Select>
        <span className="text-sm text-muted-foreground">{rows.length} students</span>
      </FilterToolbar>
      <p className="mb-4 text-sm text-muted-foreground">Each PDF is an A4 page with the front and back side by side at real ID card size. “Download all” saves one PDF per student — allow multiple downloads if your browser asks.</p>
      {!rows.length ? <EmptyState title="No students match these filters" /> : (
        <div className="grid gap-4 2xl:grid-cols-2">{rows.slice(0, shown).map((r) => <CardItem key={r.id} row={r} disabled={busy} />)}</div>
      )}
      {shown < rows.length && <div className="mt-6 text-center"><Button variant="outline" onClick={() => setShown((n) => n + PAGE * 2)}>Show more ({rows.length - shown} left)</Button></div>}
      {current && <BulkJob key={current.id} row={current} onDone={next} />}
    </div>
  );
}

function CardItem({ row, disabled }: { row: CardRow; disabled: boolean }) {
  const front = useRef<HTMLDivElement>(null), back = useRef<HTMLDivElement>(null);
  const qrUrl = useStudentQrUrl(row.reg_no);
  const [busy, setBusy] = useState(false);
  const download = async () => {
    if (!front.current || !back.current) return;
    setBusy(true);
    try { await exportIdCardA4(front.current, back.current, `ID-card-${row.reg_no}.pdf`); }
    catch (e) { console.error(e); toast.error("Could not create the PDF. Please try again."); }
    finally { setBusy(false); }
  };
  return (
    <article className="min-w-0 rounded-lg border border-border bg-card p-4">
      <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0"><h2 className="truncate font-semibold">{studentName(row)}</h2><p className="truncate text-sm text-muted-foreground">{row.reg_no} · {deptLabel(row.department)} · {row.academic_years?.name ?? "—"}</p></div>
        <Button size="sm" variant="outline" className="shrink-0" onClick={download} disabled={busy || disabled || !qrUrl} aria-label={`Download ID card of ${studentName(row)}`}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Download</Button>
      </div>
      <div className="max-w-full overflow-x-auto rounded-md bg-muted/40 p-3">
        <div className="flex w-max gap-3"><div className="shadow-md"><IdCardFront ref={front} st={row} qrUrl={qrUrl} /></div><div className="shadow-md"><IdCardBack ref={back} form={guardianOf(row)} /></div></div>
      </div>
    </article>
  );
}

/** Draws one student's card off-screen, waits for its images, saves the PDF, then reports back. */
function BulkJob({ row, onDone }: { row: CardRow; onDone: (ok: boolean) => void }) {
  const box = useRef<HTMLDivElement>(null), front = useRef<HTMLDivElement>(null), back = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const imgs = Array.from(box.current?.querySelectorAll("img") ?? []);
        await Promise.all(imgs.map((img) => img.complete ? null : new Promise((res) => { img.onload = res; img.onerror = res; })));
        if (!live || !front.current || !back.current) return;
        await exportIdCardA4(front.current, back.current, `ID-card-${row.reg_no}.pdf`);
        await new Promise((res) => setTimeout(res, 250)); // browsers drop downloads fired back to back
        if (live) done.current(true);
      } catch (e) { console.error(e); if (live) done.current(false); }
    })();
    return () => { live = false; };
  }, [row]);
  return (
    <div ref={box} aria-hidden style={{ position: "fixed", left: -10000, top: 0, width: CARD_W * 2, height: CARD_H }} className="flex">
      <IdCardFront ref={front} st={row} qrUrl={studentQrUrl(window.location.origin, row.reg_no)} /><IdCardBack ref={back} form={guardianOf(row)} />
    </div>
  );
}
