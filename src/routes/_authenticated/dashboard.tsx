import { canDownload } from "@/lib/document-access";
import { batchOf } from "@/lib/bulk";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { formatTZS } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "My documents — MwalimuPDF" },
      { name: "description", content: "Your generated and purchased documents." },
      { property: "og:title", content: "My documents — MwalimuPDF" },
      { property: "og:description", content: "Your generated and purchased documents." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const { userId } = Route.useRouteContext();
  const { data, isLoading } = useQuery({
    queryKey: ["my-orders", userId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("document_orders")
        .select(
          "reference, options, recovery_token, status, paid_at, provider, amount_tzs, created_at, document_categories(name_en), subjects(name), classes(name)",
        )
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="page-title">My documents</h1>
      {isLoading ? (
        <p className="mt-6">Loading…</p>
      ) : !data?.length ? (
        <p className="mt-6 text-muted-foreground">
          No documents yet.{" "}
          <Link to="/" className="text-primary underline">
            Generate one
          </Link>
          .
        </p>
      ) : (
        <ul className="mt-6 space-y-2">
          {data.map((o) => (
            <li key={o.reference}>
              <Link
                to="/document/$reference"
                params={{ reference: o.reference }}
                search={{ token: o.recovery_token }}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border bg-card p-4 hover:border-primary"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold">
                    {batchOf(o.options)
                      ? "Bulk · " +
                        batchOf(o.options)?.items.length +
                        " documents" +
                        (batchOf(o.options)?.discount
                          ? " · " + batchOf(o.options)?.discount + "% off"
                          : "")
                      : o.document_categories?.name_en}{" "}
                    · {o.subjects?.name} · {o.classes?.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {o.reference} · {new Date(o.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span
                  className={`shrink-0 px-2.5 py-0.5 text-xs font-semibold ${!canDownload(o) ? "bg-muted" : "bg-primary text-primary-foreground"}`}
                >
                  {!canDownload(o) ? "Preview · " + formatTZS(o.amount_tzs) : o.status}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
