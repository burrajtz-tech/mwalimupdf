import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin — MwalimuPDF" },
      { name: "robots", content: "noindex" },
      { name: "description", content: "MwalimuPDF administration." },
      { property: "og:title", content: "Admin — MwalimuPDF" },
      { property: "og:description", content: "Administration" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminLayout,
});

const tabs = [
  { to: "/admin", label: "Overview" },
  { to: "/admin/categories", label: "Categories" },
  { to: "/admin/news", label: "News & Promos" },
  { to: "/admin/subjects", label: "Subjects" },
  { to: "/admin/content", label: "Content" },
  { to: "/admin/calendar", label: "Calendar & periods" },
  { to: "/admin/orders", label: "Orders" },
  { to: "/admin/audit", label: "Audit log" },
] as const;

function AdminLayout() {
  const { userId } = Route.useRouteContext();
  const { data: isAdmin, isLoading } = useQuery({
    queryKey: ["is-admin", userId],
    queryFn: async () =>
      (
        await supabase
          .from("user_roles")
          .select("id")
          .eq("user_id", userId)
          .eq("role", "admin")
          .maybeSingle()
      ).data != null,
  });
  if (isLoading) return <p className="p-10 text-center">Loading…</p>;
  if (!isAdmin) return <p className="p-10 text-center">You don't have administrator access.</p>;
  return (
    <div className="site-width admin-area py-6 sm:py-10">
      <nav
        aria-label="Administration"
        className="flex flex-wrap gap-x-5 gap-y-1 border-b lg:gap-x-7"
      >
        {tabs.map((t) => (
          <Link
            key={t.to}
            to={t.to}
            activeOptions={{ exact: true }}
            className="admin-tab whitespace-nowrap py-2 text-sm font-medium hover:text-primary sm:py-3 sm:text-base"
            activeProps={{ className: "active-tab" }}
          >
            {t.label}
          </Link>
        ))}
      </nav>
      <div className="pt-7">
        <Outlet />
      </div>
    </div>
  );
}
