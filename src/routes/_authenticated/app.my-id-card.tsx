import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { RoleGate } from "@/components/app/AppShell";
import { EmptyState, Loading, PageHeader, portalHead } from "@/components/app/bits";
import { StaffCardItem } from "@/components/app/StaffIdCard";
import { StaffProfileForm } from "@/components/app/StaffProfileForm";
import { staffCardsQuery } from "@/lib/staff-card";
import { useMe } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/app/my-id-card")({
  staticData: { sitemap: false },
  head: () => portalHead("ID Card", "Your staff identity card at Albani Katsina."),
  component: () => <RoleGate roles={["admin", "headmaster", "teacher"]}><MyIdCard /></RoleGate>,
});

function MyIdCard() {
  const { data: me } = useMe();
  const { data, isLoading, error } = useQuery(staffCardsQuery);
  const card = data?.find((c) => c.user_id === me?.id);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="ID Card" subtitle="Your staff identity card. The PDF is an A4 page with the front and back side by side at real ID card size." />
      {isLoading ? <Loading /> : !card ? <EmptyState title="Your ID card is not ready" body={error ? "Could not load your card. Please try again." : "Ask the administrator to check your staff account."} /> : <>
        <StaffCardItem card={card} />
        <StaffProfileForm card={card} />
      </>}
    </div>
  );
}
