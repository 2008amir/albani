import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader } from "@/components/app/bits";
import { StudentList } from "@/components/app/StudentList";

export const Route = createFileRoute("/_authenticated/app/graduated")({
  staticData: { sitemap: false },
  component: () => <RoleGate roles={["admin", "headmaster"]} module="students"><Graduated /></RoleGate>,
});

function Graduated() {
  const [dept, setDept] = useState<string | undefined>();
  return (
    <div>
      <PageHeader title="Graduated students" subtitle="Permanent records — academic and payment history is preserved" />
      <StudentList status="graduated" dept={dept} onDept={setDept} />
    </div>
  );
}
