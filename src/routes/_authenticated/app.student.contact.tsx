import { createFileRoute } from "@tanstack/react-router";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader } from "@/components/app/bits";
import { ContactList } from "@/components/public/ContactList";

export const Route = createFileRoute("/_authenticated/app/student/contact")({
  staticData: { sitemap: false },
  component: () => <RoleGate roles={["student"]}><PageHeader title="Contact the school" /><ContactList /></RoleGate>,
});
