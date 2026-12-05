import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Search, UserRound, ArrowUpRight } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { EmptyState, FilterToolbar, PageHeader, portalHead } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { mediaUrl } from "@/lib/media";
import { isCompletedStudentProfile } from "@/lib/updated-students";
import { meQuery } from "@/lib/me";

const updatedStudentsQuery = queryOptions({
  queryKey: ["updated-students"],
  queryFn: async () => {
    const getPage = async (offset: number) => {
      const { data, error } = await supabase.from("student_forms")
        .select("*, students!inner(id, reg_no, photo_path)")
        .order("updated_at", { ascending: false }).order("student_id")
        .range(offset, offset + 999);
      if (error) throw error;
      return data ?? [];
    };
    const rows = await getPage(0);
    let lastLength = rows.length;
    while (lastLength === 1000) {
      const next = await getPage(rows.length);
      lastLength = next.length;
      rows.push(...next);
    }
    return rows.filter(isCompletedStudentProfile);
  },
});

export const Route = createFileRoute("/_authenticated/app/updated-students")({
  staticData: { sitemap: false },
  head: () => portalHead("Updated Students", "Completed student profiles and passport photos in the Albani Katsina administrator portal."),
  loader: async ({ context }) => {
    const me = await context.queryClient.ensureQueryData(meQuery);
    if (me?.primaryRole === "admin") await context.queryClient.ensureQueryData(updatedStudentsQuery);
  },
  component: () => <RoleGate roles={["admin"]}><UpdatedStudents /></RoleGate>,
});

function UpdatedStudents() {
  const { data } = useSuspenseQuery(updatedStudentsQuery);
  const [search, setSearch] = useState("");
  const [photo, setPhoto] = useState<{ url: string; name: string; reg: string } | null>(null);
  const rows = useMemo(() => data.filter((row) =>
    [row.first_name, row.second_name, row.other_name, row.students.reg_no, row.phone]
      .join(" ").toLowerCase().includes(search.trim().toLowerCase())), [data, search]);

  return <div>
    <PageHeader title="Updated Students" subtitle={`${data.length} completed profiles`} />
    <FilterToolbar search={<div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pl-9" aria-label="Search updated students" placeholder="Name, registration number or phone" value={search} onChange={(e) => setSearch(e.target.value)} /></div>}><span className="text-sm text-muted-foreground">{rows.length} students</span></FilterToolbar>
    {!rows.length ? <EmptyState title={search ? "No matching students" : "No completed profiles yet"} /> :
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map((row) => {
          const name = [row.first_name, row.second_name, row.other_name].filter(Boolean).join(" ");
          const url = row.students.photo_path ? mediaUrl(row.students.photo_path) : null;
          return <article key={row.student_id} className="min-w-0 overflow-hidden rounded-lg border border-border bg-card">
            {url ? <Button variant="ghost" className="h-auto w-full rounded-none p-0" aria-label={`View photo of ${name}`} onClick={() => setPhoto({ url, name, reg: row.students.reg_no })}>
              <img src={url} alt={name} loading="lazy" className="aspect-[4/3] w-full object-contain bg-muted" />
            </Button> : <div className="flex aspect-[4/3] items-center justify-center bg-muted text-muted-foreground"><UserRound className="h-16 w-16" aria-label="No passport photo" /></div>}
            <div className="space-y-3 p-4">
              <h2 className="break-words text-lg font-semibold">{name}</h2>
              <dl className="space-y-2 text-sm">
                <div><dt className="text-muted-foreground">Registration number</dt><dd className="break-all font-mono">{row.students.reg_no}</dd></div>
                <div><dt className="text-muted-foreground">Phone number</dt><dd><a href={`tel:${row.phone}`} className="text-primary">{row.phone}</a></dd></div>
                <div><dt className="text-muted-foreground">Password</dt><dd>Private — not viewable</dd></div>
              </dl>
              <Button variant="outline" className="w-full" asChild><Link to="/app/students/$id" params={{ id: row.student_id }}>Student profile<ArrowUpRight className="h-4 w-4" /></Link></Button>
            </div>
          </article>;
        })}
      </div>}
    <Dialog open={!!photo} onOpenChange={(open) => { if (!open) setPhoto(null); }}>
      <DialogContent className="max-w-3xl">
        <DialogHeader><DialogTitle>{photo?.name}</DialogTitle><DialogDescription>{photo?.reg}</DialogDescription></DialogHeader>
        {photo && <img src={photo.url} alt={`Full passport photo of ${photo.name}`} className="max-h-[70dvh] w-full object-contain" />}
      </DialogContent>
    </Dialog>
  </div>;
}