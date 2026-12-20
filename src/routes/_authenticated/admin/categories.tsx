import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { logAudit } from "@/lib/audit";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { adminSettingsQuery } from "@/lib/queries";
import { useEffect, useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { DEFAULT_PAYMENT_METHODS, type PaymentMethod } from "@/lib/payment-methods";
import { DEFAULT_TEACHER_SMS_TEMPLATE } from "@/lib/admin-orders";

export const Route = createFileRoute("/_authenticated/admin/categories")({
  head: () => ({
    meta: [
      { title: "Document categories — MwalimuPDF" },
      { name: "description", content: "Manage available documents and prices." },
      { property: "og:title", content: "Document categories — MwalimuPDF" },
      { property: "og:description", content: "Manage available documents and prices." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Categories,
});

function Categories() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin-cats"],
    queryFn: async () =>
      (await supabase.from("document_categories").select("*").order("sort_order")).data ?? [],
  });
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin-cats"] });
    qc.invalidateQueries({ queryKey: ["categories"] });
  };
  const update = useMutation({
    mutationFn: async (v: {
      id: string;
      patch: { is_active?: boolean; base_price_tzs?: number };
    }) => {
      const { error } = await supabase.from("document_categories").update(v.patch).eq("id", v.id);
      if (error) throw error;
      await logAudit("category.update", "document_categories", v);
    },
    onSuccess: refresh,
    onError: () => toast.error("Could not save"),
  });
  const settings = useQuery(adminSettingsQuery);
  const [st, setSt] = useState({
    bulk_discount: 0,
    bulk_minimum: 5,
    lipa_namba: "",
    lipa_name: "",
    default_year: 2026,
    payment_note: "",
    teacher_sms_template: DEFAULT_TEACHER_SMS_TEMPLATE,
  });
  const [methods, setMethods] = useState<PaymentMethod[]>(DEFAULT_PAYMENT_METHODS);
  const setM = (i: number, patch: Partial<PaymentMethod>) =>
    setMethods(methods.map((m, j) => (j === i ? { ...m, ...patch } : m)));
  useEffect(() => {
    if (settings.data) {
      setSt({
        bulk_discount: settings.data.bulk_discount,
        bulk_minimum: settings.data.bulk_minimum,
        lipa_namba: settings.data.lipa_namba,
        lipa_name: settings.data.lipa_name,
        default_year: settings.data.default_year,
        payment_note: settings.data.payment_note,
        teacher_sms_template: settings.data.teacher_sms_template || DEFAULT_TEACHER_SMS_TEMPLATE,
      });
      setMethods(settings.data.payment_methods);
    }
  }, [settings.data]);
  const saveSettings = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("app_settings").upsert({
        id: true,
        ...st,
        payment_methods: methods,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      await logAudit("settings.update", "app_settings", { ...st, payment_methods: methods });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["app-settings"] });
      toast.success("Saved");
    },
    onError: () => toast.error("Could not save"),
  });
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Categories</h1>
        <Button variant="outline" asChild>
          <Link to="/admin/news">News &amp; Promos</Link>
        </Button>
      </div>
      <form
        className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-4 sm:items-end"
        onSubmit={(e) => {
          e.preventDefault();
          saveSettings.mutate();
        }}
      >
        <div className="grid gap-1.5">
          <Label htmlFor="ln">Lipa Namba</Label>
          <Input
            id="ln"
            inputMode="numeric"
            pattern="[0-9]+"
            value={st.lipa_namba}
            onChange={(e) => setSt({ ...st, lipa_namba: e.target.value.slice(0, 30) })}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="lnn">Lipa Namba name</Label>
          <Input
            id="lnn"
            value={st.lipa_name}
            onChange={(e) => setSt({ ...st, lipa_name: e.target.value.slice(0, 80) })}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="dy">Default year</Label>
          <Input
            id="dy"
            type="number"
            min={2020}
            max={2100}
            value={st.default_year}
            onChange={(e) => setSt({ ...st, default_year: Number(e.target.value) })}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="discount">Bulk discount (%)</Label>
          <Input
            id="discount"
            required
            type="number"
            min={0}
            max={99}
            step={1}
            value={st.bulk_discount}
            onChange={(e) => setSt({ ...st, bulk_discount: Number(e.target.value) })}
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="minimum">Minimum documents for discount</Label>
          <Input
            id="minimum"
            type="number"
            min={4}
            max={15000}
            step={1}
            required
            value={st.bulk_minimum || ""}
            onChange={(e) => setSt({ ...st, bulk_minimum: Number(e.target.value) })}
          />
        </div>
        <p className="text-sm text-muted-foreground sm:col-span-2">
          The discount applies to the entire order once it reaches this document count. Smaller
          orders pay full price. Set the percentage to 0 to turn off the offer.
        </p>
        <Button type="submit" disabled={saveSettings.isPending || !settings.data}>
          Save settings
        </Button>
        <div className="grid gap-3 sm:col-span-4">
          <p className="font-semibold">Payment instructions per network</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {methods.map((m, i) => (
              <div key={i} className="grid gap-2 rounded-md border p-3">
                <div className="grid grid-cols-2 gap-2">
                  <div className="grid gap-1">
                    <Label htmlFor={`mn${i}`}>Network name</Label>
                    <Input id={`mn${i}`} value={m.name} readOnly />
                  </div>
                  <div className="grid gap-1">
                    <Label htmlFor={`mu${i}`}>USSD code</Label>
                    <Input
                      id={`mu${i}`}
                      value={m.ussd}
                      onChange={(e) => setM(i, { ussd: e.target.value.slice(0, 20) })}
                    />
                  </div>
                </div>
                <div className="grid gap-1">
                  <Label htmlFor={`ms${i}`}>Steps (one per line)</Label>
                  <Textarea
                    id={`ms${i}`}
                    rows={6}
                    value={m.steps.join("\n")}
                    onChange={(e) => setM(i, { steps: e.target.value.split("\n").slice(0, 15) })}
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="grid gap-1">
            <Label htmlFor="pnote">Extra note for teachers</Label>
            <Textarea
              id="pnote"
              rows={2}
              value={st.payment_note}
              onChange={(e) => setSt({ ...st, payment_note: e.target.value.slice(0, 500) })}
              placeholder="e.g. Once paid, keep the SMS or call 0694084440 if not unlocked."
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={saveSettings.isPending || !settings.data}>
              Save instructions
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => setMethods(DEFAULT_PAYMENT_METHODS)}
            >
              Reset to defaults
            </Button>
          </div>
          <div className="grid gap-1.5 border-t pt-4">
            <Label htmlFor="teacher-sms">SMS sent to teacher</Label>
            <Textarea
              id="teacher-sms"
              rows={6}
              maxLength={1000}
              value={st.teacher_sms_template}
              onChange={(e) => setSt({ ...st, teacher_sms_template: e.target.value })}
            />
            <p className="text-xs text-muted-foreground">
              Use {"{{teacher}}"}, {"{{phone}}"}, {"{{school}}"} and {"{{reference}}"} where those
              details should appear.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={saveSettings.isPending || !settings.data}>
                Save teacher SMS
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setSt({ ...st, teacher_sms_template: DEFAULT_TEACHER_SMS_TEMPLATE })}
              >
                Reset SMS
              </Button>
            </div>
          </div>
        </div>
      </form>
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-muted text-left">
            <tr>
              <th className="p-3">Name</th>
              <th className="p-3">Layout</th>
              <th className="p-3">Price (TZS)</th>
              <th className="p-3">Active</th>
            </tr>
          </thead>
          <tbody>
            {data?.map((c) => (
              <tr key={c.id} className="border-t">
                <td className="p-3">
                  <p className="font-semibold">{c.name_en}</p>
                  <p className="text-xs text-muted-foreground">
                    {c.name_sw} · /{c.slug}
                  </p>
                </td>
                <td className="p-3">{c.layout}</td>
                <td className="p-3">
                  <Input
                    className="w-28"
                    type="number"
                    defaultValue={c.base_price_tzs}
                    onBlur={(e) => {
                      const v = Number(e.target.value);
                      if (v !== c.base_price_tzs && v >= 0)
                        update.mutate({ id: c.id, patch: { base_price_tzs: v } });
                    }}
                  />
                </td>
                <td className="p-3">
                  <Switch
                    checked={c.is_active}
                    onCheckedChange={(v) => update.mutate({ id: c.id, patch: { is_active: v } })}
                    aria-label={`Active ${c.name_en}`}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
