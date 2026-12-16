import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/admin/audit")({
  head: () => ({
    meta: [
      { title: "Audit trail — MwalimuPDF" },
      { name: "description", content: "Review administrator actions." },
      { property: "og:title", content: "Audit trail — MwalimuPDF" },
      { property: "og:description", content: "Review administrator actions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Audit,
});

function Audit() {
  const { data } = useQuery({
    queryKey: ["audit"],
    queryFn: async () =>
      (
        await supabase
          .from("audit_logs")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(200)
      ).data ?? [],
  });
  return (
    <>
      <h1 className="page-title mb-6">Audit log</h1>
      <ul className="divide-y rounded-xl border bg-card text-sm">
        {data?.map((l) => (
          <li key={l.id} className="p-3">
            <span className="font-semibold">{l.action}</span>{" "}
            <span className="text-muted-foreground">
              · {new Date(l.created_at).toLocaleString()}
            </span>
            <pre className="mt-1 overflow-x-auto text-xs text-muted-foreground">
              {JSON.stringify(l.details)}
            </pre>
          </li>
        ))}
        {!data?.length && (
          <li className="p-6 text-center text-muted-foreground">No admin actions yet.</li>
        )}
      </ul>
    </>
  );
}
