import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { recoverOrders } from "@/lib/orders.functions";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/recover")({
  head: () => ({
    meta: [
      { title: "Recover your documents — MwalimuPDF" },
      {
        name: "description",
        content: "Return to a preview, finish payment or download a paid document.",
      },
      { property: "og:title", content: "Recover your documents — MwalimuPDF" },
      { property: "og:description", content: "Find your documents with your phone number." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Recover,
});

function Recover() {
  const { t, lang } = useI18n();
  const recover = useServerFn(recoverOrders);
  const [phone, setPhone] = useState("");
  const [school, setSchool] = useState("");
  const m = useMutation({
    mutationFn: (p: string) => recover({ data: { phone_number: p, school_name: school } }),
    onError: () =>
      toast.error(
        lang === "sw"
          ? "Weka namba sahihi ya simu na jina la shule."
          : "Enter a valid Tanzanian mobile number and school name.",
      ),
  });
  return (
    <main className="mx-auto max-w-xl px-4 py-10">
      <h1 className="page-title">{t("recover")}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {lang === "sw"
          ? "Weka namba ya simu na jina la shule ulizotumia kuhakiki hati. Unaweza kuendelea kulipa au kupakua hati iliyolipiwa."
          : "Enter the phone number and school name used for your preview. You can continue payment or download a verified order."}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          m.mutate(phone.replace(/\s/g, ""));
        }}
        className="mt-7 grid gap-5"
      >
        <div className="grid gap-1.5">
          <Label htmlFor="p">{t("phone")}</Label>
          <Input
            id="p"
            inputMode="tel"
            placeholder="0712 345 678"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="s">{lang === "sw" ? "Jina la shule" : "School name"}</Label>
          <Input
            id="s"
            placeholder="Mahiwa SS"
            value={school}
            onChange={(e) => setSchool(e.target.value)}
            required
            minLength={2}
          />
        </div>
        <Button type="submit" disabled={m.isPending}>
          {m.isPending ? "…" : t("recover")}
        </Button>
      </form>
      {m.data &&
        (m.data.length === 0 ? (
          <p className="mt-6 text-center text-sm text-muted-foreground">
            {lang === "sw"
              ? "Hakuna hati zilizopatikana kwa namba na shule hii."
              : "No documents found for this number and school."}
          </p>
        ) : (
          <ul className="mt-6 space-y-2">
            {m.data.map((o) => (
              <li key={o.reference}>
                <Link
                  to="/document/$reference"
                  params={{ reference: o.reference }}
                  search={{ token: o.token }}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border bg-card p-4 hover:border-primary"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">
                      {o.category} · {o.subject} · {o.klass}
                    </p>
                    <p className="truncate text-sm">
                      {o.teacher_name} · {o.school_name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {o.year} · {new Date(o.created_at).toLocaleDateString("en-GB")} ·{" "}
                      {o.status === "paid" || o.status === "exempt"
                        ? lang === "sw"
                          ? "Tayari kupakua"
                          : "Ready to download"
                        : lang === "sw"
                          ? "Hakiki na malipo"
                          : "Preview & payment"}
                    </p>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-primary" />
                </Link>
              </li>
            ))}
          </ul>
        ))}
    </main>
  );
}
