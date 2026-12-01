import { createFileRoute } from "@tanstack/react-router";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader } from "@/components/app/bits";
import { NewsGrid } from "@/components/public/NewsGrid";

export const Route = createFileRoute("/_authenticated/app/student/news/")({
  staticData: { sitemap: false },
  component: () => <RoleGate roles={["student"]}><PageHeader title="School news" /><NewsGrid linkTo="student" /></RoleGate>,
});
