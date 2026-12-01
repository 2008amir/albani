import { createFileRoute, redirect } from "@tanstack/react-router";

// Registration fees were merged into the single School Fee page.
export const Route = createFileRoute("/_authenticated/app/registration-fees")({
  staticData: { sitemap: false },
  beforeLoad: () => { throw redirect({ to: "/app/fees", replace: true }); },
});
