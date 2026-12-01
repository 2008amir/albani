import { createFileRoute } from "@tanstack/react-router";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader } from "@/components/app/bits";
import { GalleryGrid } from "@/components/public/GalleryGrid";

export const Route = createFileRoute("/_authenticated/app/photos")({
  staticData: { sitemap: false },
  component: () => <RoleGate roles={["student", "teacher"]}><PageHeader title="Photo gallery" /><GalleryGrid /></RoleGate>,
});
