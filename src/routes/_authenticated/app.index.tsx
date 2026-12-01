import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useMe } from "@/lib/me";
import { Loading } from "@/components/app/bits";

export const Route = createFileRoute("/_authenticated/app/")({
  staticData: { sitemap: false }, component: AppHome });

function AppHome() {
  const { data: me } = useMe();
  if (!me) return <Loading />;
  if (me.primaryRole === "teacher") return <Navigate to="/app/teacher" replace />;
  if (me.primaryRole === "student") return <Navigate to="/app/student" replace />;
  return <Navigate to="/app/dashboard" replace />;
}
