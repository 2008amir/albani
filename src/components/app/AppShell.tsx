import { Link, useNavigate, useLocation } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  LayoutDashboard, Users, GraduationCap, UserRound, ClipboardList, Wallet, Phone, MessageSquare, Contact, Image, BookOpen,
  Newspaper, Receipt, CalendarRange, Settings, Bell, LogOut, Menu, KeyRound, FileText, History, School, ArrowUpRight, ChevronRight, ScrollText, IdCard,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useMe, canDo, type Me } from "@/lib/me";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Loading } from "@/components/app/bits";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { SCHOOL_NAME, SCHOOL_NAME_AR, deptLabel, fmtDateTime } from "@/lib/school";
import { cn } from "@/lib/utils";
import { NotificationToggleItem, NotificationPrompt } from "@/components/app/PushControls";

type NavItem = { to: string; label: string; icon: any; module?: string };

const STAFF_NAV: NavItem[] = [
  { to: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard, module: "dashboard" },
  { to: "/app/teachers", label: "Teachers", icon: Users, module: "teachers" },
  { to: "/app/students", label: "Students", icon: UserRound, module: "students" },
  { to: "/app/id-cards", label: "Student ID Cards", icon: IdCard, module: "students" },
  { to: "/app/staff-id-cards", label: "Staff ID Cards", icon: IdCard, module: "teachers" },
  { to: "/app/graduated", label: "Graduated Students", icon: GraduationCap, module: "students" },
  { to: "/app/results", label: "Results", icon: ClipboardList, module: "results" },
  { to: "/app/fees", label: "School Fee", icon: Wallet, module: "fees" },
  { to: "/app/school-rules", label: "School Rules", icon: ScrollText, module: "students" },
  { to: "/app/undertaking-form", label: "Undertaking Form", icon: ScrollText, module: "students" },
  { to: "/app/contacts", label: "Contacts", icon: Phone, module: "contacts" },
  { to: "/app/suggestions", label: "Suggestions", icon: MessageSquare, module: "suggestions" },
  { to: "/app/staff", label: "Staff Directory", icon: Contact, module: "staff" },
  { to: "/app/gallery", label: "Photo Gallery", icon: Image, module: "gallery" },
  { to: "/app/programmes", label: "Programmes", icon: BookOpen, module: "programmes" },
  { to: "/app/news", label: "News", icon: Newspaper, module: "news" },
  { to: "/app/academic-years", label: "Academic Years", icon: CalendarRange, module: "academic_years" },
  { to: "/app/reports", label: "Reports", icon: FileText, module: "dashboard" },
];

const MY_ID_CARD: NavItem = { to: "/app/my-id-card", label: "ID Card", icon: IdCard };

function navFor(me: Me): NavItem[] {
  if (me.primaryRole === "admin") return [...STAFF_NAV, MY_ID_CARD, { to: "/app/updated-students", label: "Updated Students", icon: Contact }, { to: "/app/settings", label: "Settings", icon: Settings }];
  if (me.primaryRole === "headmaster") return [...STAFF_NAV.filter((n) => !["/app/school-rules", "/app/undertaking-form"].includes(n.to) && (!n.module || canDo(me, n.module, "view"))), MY_ID_CARD];
  if (me.primaryRole === "teacher") {
    const depts = me.teacher?.departments ?? [];
    return [
      { to: "/app/teacher", label: "Dashboard", icon: LayoutDashboard },
      ...depts.map((d) => ({ to: `/app/teacher/results/${d}`, label: `${deptLabel(d)} Results`, icon: ClipboardList })),
      { to: "/app/teacher/history", label: "Result History", icon: History },
      MY_ID_CARD,
      { to: "/app/photos", label: "Photo Gallery", icon: Image },
    ];
  }
  return [
    { to: "/app/student", label: "Dashboard", icon: LayoutDashboard },
    { to: "/app/student/results", label: "Results", icon: ClipboardList },
    { to: "/app/student/profile", label: "Profile", icon: Contact },
    { to: "/app/student/documents", label: "ID Card / Form", icon: IdCard },
    { to: "/app/student/fees", label: "School Fee", icon: Wallet },
    { to: "/app/student/contact", label: "Contact", icon: Phone },
    { to: "/app/student/news", label: "News", icon: Newspaper },
    { to: "/app/photos", label: "Photo Gallery", icon: Image },
  ];
}

const ROLE_LABEL = { admin: "Administrator", headmaster: "Headmaster", teacher: "Teacher", student: "Student" };

function SideNav({ me, onNavigate }: { me: Me; onNavigate?: () => void }) {
  const items = navFor(me);
  const groups = me.primaryRole === "admin" || me.primaryRole === "headmaster" ? [
    { label: "School", items: items.filter((n) => ["/app/dashboard", "/app/teachers", "/app/students", "/app/id-cards", "/app/staff-id-cards", "/app/updated-students", "/app/graduated", "/app/school-rules", "/app/undertaking-form", "/app/results", "/app/academic-years"].includes(n.to)) },
    { label: "Finance", items: items.filter((n) => ["/app/fees", "/app/registration-fees", "/app/reports"].includes(n.to)) },
    { label: "Website", items: items.filter((n) => ["/app/contacts", "/app/suggestions", "/app/staff", "/app/gallery", "/app/programmes", "/app/news"].includes(n.to)) },
    { label: "Administration", items: items.filter((n) => ["/app/my-id-card", "/app/settings"].includes(n.to)) },
  ] : [{ label: "My portal", items }];
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="border-b border-sidebar-border px-5 py-5">
        <div className="flex items-center gap-3"><School className="h-7 w-7 shrink-0 text-sidebar-primary" /><p className="font-serif text-lg font-semibold text-sidebar-accent-foreground">{SCHOOL_NAME}</p></div>
        <p dir="rtl" lang="ar" className="mt-2 font-arabic text-xs leading-relaxed text-sidebar-foreground/70">{SCHOOL_NAME_AR}</p>
        <p className="mt-3 text-xs font-medium text-sidebar-primary">{ROLE_LABEL[me.primaryRole]} portal{me.primaryRole === "headmaster" && me.headmasterDepartment ? ` · ${deptLabel(me.headmasterDepartment)}` : ""}</p>
      </div>
      <nav aria-label="Portal navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
        {groups.filter((g) => g.items.length > 0).map((g) => <div key={g.label}>
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase text-sidebar-foreground/50">{g.label}</p>
          <div className="space-y-0.5">{g.items.map((n) => (
          <Link key={n.to} to={n.to as any} onClick={onNavigate}
            className="flex min-h-9 items-center gap-3 rounded-md border-l-2 border-transparent px-3 py-2 text-sm text-sidebar-foreground/85 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
            activeProps={{ className: "border-sidebar-primary bg-sidebar-accent !text-sidebar-accent-foreground font-semibold" }}
            activeOptions={{ exact: n.to === "/app/teacher" || n.to === "/app/student" }}>
            <n.icon className="h-4 w-4 shrink-0" />{n.label}
          </Link>
        ))}</div></div>)}
      </nav>
      <div className="border-t border-sidebar-border p-3"><Link to="/" className="flex items-center justify-between px-3 py-2 text-xs text-sidebar-foreground/70 hover:text-sidebar-primary">School website<ArrowUpRight className="h-4 w-4" /></Link></div>
    </div>
  );
}

function Notifications({ me }: { me: Me }) {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["notifications", me.id],
    refetchInterval: 60_000,
    queryFn: async () => (await supabase.from("notifications").select("*").eq("user_id", me.id).order("created_at", { ascending: false }).limit(30)).data ?? [],
  });
  const unread = (data ?? []).filter((n) => !n.read_at).length;
  const markAll = async () => {
    await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", me.id).is("read_at", null);
    qc.invalidateQueries({ queryKey: ["notifications", me.id] });
  };
  const markOne = async (id: string) => {
    await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["notifications", me.id] });
  };
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label="Notifications">
          <Bell className="h-5 w-5" />
          {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">{unread}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center justify-between border-b border-border px-4 py-3"><span className="font-semibold">Notifications</span>{unread > 0 && <button onClick={markAll} className="text-xs text-primary">Mark all read</button>}</div>
        <div className="max-h-96 overflow-y-auto">
          {!data?.length ? <p className="p-6 text-center text-sm text-muted-foreground">No notifications</p> : data.map((n) => (
            <Link key={n.id} to={(n.link || "/app") as any} onClick={() => markOne(n.id)} className={cn("block border-b border-border px-4 py-3 text-sm hover:bg-muted", !n.read_at && "bg-accent/40")}>
              <p className="font-medium">{n.title}</p><p className="text-muted-foreground">{n.body}</p><p className="mt-1 text-[11px] text-muted-foreground">{fmtDateTime(n.created_at)}</p>
            </Link>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { data: me, isLoading, error } = useMe();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const pathname = useLocation({ select: (location) => location.pathname });

  const signOut = async () => {
    await qc.cancelQueries(); qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/login", search: { redirect: undefined, tab: me?.primaryRole === "student" ? "student" : "staff" }, replace: true });
  };

  useEffect(() => {
    if (!me) return;
    if (me.profile && me.profile.status !== "active") { void signOut(); return; }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me]);

  if (isLoading) return <div className="min-h-screen"><Loading label="Loading your portal…" /></div>;
  if (error || !me) return <div className="p-10 text-center"><p>Could not load your account.</p><Button className="mt-4" onClick={signOut}>Sign in again</Button></div>;
  if (me.primaryRole === "student" && !me.student) {
    return (
      <div className="flex min-h-screen items-center justify-center p-6 text-center">
        <div className="card-surface max-w-md p-8">
          <h1 className="text-xl font-semibold">Account not linked</h1>
          <p className="mt-2 text-sm text-muted-foreground">This account has no student record or role assigned yet. An administrator must assign your role.</p>
          <Button className="mt-5" onClick={signOut}>Sign out</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="school-portal flex min-h-screen bg-background">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 lg:block"><SideNav me={me} /></aside>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="w-72 border-none p-0"><SheetTitle className="sr-only">Navigation</SheetTitle><SideNav me={me} onNavigate={() => setOpen(false)} /></SheetContent>
      </Sheet>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-card/95 px-4 backdrop-blur sm:px-6">
          <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="h-5 w-5" /></Button>
          <div className="flex min-w-0 flex-1 items-center gap-2 text-sm"><span className="hidden text-muted-foreground md:block">{ROLE_LABEL[me.primaryRole]}</span><ChevronRight className="hidden h-3.5 w-3.5 text-muted-foreground md:block" /><span className="truncate font-medium">{navFor(me).find((n) => pathname === n.to || (n.to !== "/app/student" && n.to !== "/app/teacher" && pathname.startsWith(`${n.to}/`)))?.label ?? "School portal"}</span></div>
          <Notifications me={me} />
          <NotificationPrompt userId={me.id} />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="gap-2 px-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground">{(me.profile?.full_name || me.email || "?").slice(0, 1).toUpperCase()}</span>
                <span className="hidden text-left text-sm sm:block"><span className="block font-medium leading-tight">{me.profile?.full_name || me.email}</span><span className="block text-xs text-muted-foreground">{ROLE_LABEL[me.primaryRole]}</span></span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel className="truncate">{me.student?.reg_no || me.email}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {me.primaryRole === "student" && <DropdownMenuItem asChild><Link to="/app/student/profile"><UserRound className="h-4 w-4" />Profile</Link></DropdownMenuItem>}
              <NotificationToggleItem userId={me.id} />
              <DropdownMenuItem asChild><Link to="/change-password"><KeyRound className="h-4 w-4" />Change password</Link></DropdownMenuItem>
              <DropdownMenuItem onClick={signOut}><LogOut className="h-4 w-4" />Sign out</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>
        {me.primaryRole === "student" && me.student && <ProfileReminder studentId={me.student.id} onProfile={pathname === "/app/student/profile"} />}
        <main className="portal-content mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8 animate-fade-soft">{children}</main>
      </div>
    </div>
  );
}

function ProfileReminder({ studentId, onProfile }: { studentId: string; onProfile: boolean }) {
  const navigate = useNavigate();
  const [dismissed, setDismissed] = useState(false);
  const { data: done } = useQuery({
    queryKey: ["my-form-done", studentId],
    queryFn: async () => !!(await supabase.from("student_forms").select("student_id").eq("student_id", studentId).maybeSingle()).data,
  });
  const open = done === false && !dismissed && !onProfile;
  return (
    <AlertDialog open={open} onOpenChange={(o) => { if (!o) setDismissed(true); }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Update your profile</AlertDialogTitle>
          <AlertDialogDescription>Please complete your profile form so you can download your ID card.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Later</AlertDialogCancel>
          <AlertDialogAction onClick={() => { setDismissed(true); navigate({ to: "/app/student/profile" }); }}>Update profile</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function RoleGate({ roles, module, children }: { roles: Me["primaryRole"][]; module?: string; children: ReactNode }) {
  const { data: me } = useMe();
  if (!me) return null;
  const ok = roles.includes(me.primaryRole) && (!module || me.primaryRole !== "headmaster" || canDo(me, module, "view"));
  if (!ok) return <div className="card-surface mx-auto mt-10 max-w-md p-8 text-center"><h2 className="text-xl font-semibold">No access</h2><p className="mt-2 text-sm text-muted-foreground">You do not have permission to view this page.</p></div>;
  return <>{children}</>;
}
