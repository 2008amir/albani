import { createFileRoute, Link } from "@tanstack/react-router";
import { RoleGate } from "@/components/app/AppShell";
import { NewsArticle } from "@/components/public/NewsArticle";

export const Route = createFileRoute("/_authenticated/app/student/news/$id")({
  staticData: { sitemap: false },
  component: () => {
    const { id } = Route.useParams();
    return <RoleGate roles={["student"]}><Link to="/app/student/news" className="text-sm text-primary">← News</Link><div className="card-surface mt-3 overflow-hidden"><NewsArticle id={id} /></div></RoleGate>;
  },
});
