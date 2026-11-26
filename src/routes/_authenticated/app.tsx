import { createFileRoute, Outlet } from "@tanstack/react-router";
import { AppShell } from "@/components/app/AppShell";

export const Route = createFileRoute("/_authenticated/app")({
  head: () => ({ meta: [{ title: "Portal — Albani Katsina" }, { name: "robots", content: "noindex" }] }),
  component: () => <AppShell><Outlet /></AppShell>,
});
