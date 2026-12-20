import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { CheckCircle, Copy, Phone } from "lucide-react";
import { toast } from "sonner";
import { useI18n } from "@/lib/i18n";
import { reportPayment } from "@/lib/orders.functions";
import { formatTZS, settingsQuery } from "@/lib/queries";
import { receiptPattern } from "@/lib/document-access";
import { MOBILE_NETWORKS, ussdHref } from "@/lib/payment-methods";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

export function PaymentPanel({
  amount,
  reference,
  token,
  provider,
  submitted,
  check,
  checking,
}: {
  amount: number;
  reference: string;
  token: string;
  provider: string | null;
  submitted: boolean;
  check: () => void;
  checking: boolean;
}) {
  const settings = useQuery(settingsQuery);
  const { lang } = useI18n();
  const L = (en: string, sw: string) => (lang === "sw" ? sw : en);
  const [method, setMethod] = useState("");
  const [receipt, setReceipt] = useState("");
  const [editing, setEditing] = useState(false);
  const send = useMutation({
    mutationFn: ({ id, network }: { id: string; network: string }) =>
      reportPayment({ data: { reference, token, receipt: id, network } }),
    onSuccess: () => {
      setEditing(false);
      setReceipt("");
      check();
    },
  });
  const data = settings.data;
  if (settings.isLoading)
    return (
      <p role="status" className="p-4">
        {L("Loading payment instructions…", "Inapakia maelekezo ya malipo…")}
      </p>
    );
  if (settings.isError || !/^\d+$/.test(data?.lipa_namba.trim() ?? "") || !data)
    return (
      <div className="mt-3 bg-white p-5" role="alert">
        {L(
          "Payment details are unavailable. Please contact support before sending money.",
          "Taarifa za malipo hazipatikani. Wasiliana na huduma kwa wateja kabla ya kulipa.",
        )}{" "}
        <a className="underline" href="/#contact">
          {L("Contact us", "Wasiliana nasi")}
        </a>
        <Button variant="link" onClick={() => void settings.refetch()}>
          {L("Try again", "Jaribu tena")}
        </Button>
      </div>
    );
  const namba = data.lipa_namba.trim();
  const preferred = MOBILE_NETWORKS.find((n) => n.id === provider)?.name;
  const selected =
    data.payment_methods.find((p) => p.name === (method || provider)) ??
    data.payment_methods.find(
      (p) => preferred && p.name.toLowerCase().includes(preferred.toLowerCase()),
    ) ??
    data.payment_methods[0];
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(namba);
      toast.success(L("Lipa Namba copied", "Lipa Namba imenakiliwa"));
    } catch {
      toast.error(L("Please write down the Lipa Namba.", "Tafadhali andika Lipa Namba."));
    }
  };
  const pending = submitted || send.isSuccess;
  return (
    <section
      aria-label={L("Payment", "Malipo")}
      className="mt-3 grid gap-6 bg-white p-5 md:grid-cols-2 sm:p-7"
    >
      <div className="min-w-0">
        <h2 className="text-2xl font-medium tracking-tight">
          {pending
            ? L("Payment details", "Taarifa za malipo")
            : L("Pay by Lipa Namba", "Lipa kwa Lipa Namba")}
        </h2>
        <div className="mt-4 border-l-4 border-primary bg-secondary px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <span>Lipa Namba</span>
            <b className="break-all text-xl">{namba}</b>
            <Button size="sm" variant="ghost" onClick={() => void copy()}>
              <Copy />
              {L("Copy", "Nakili")}
            </Button>
          </div>
          {data.lipa_name && <p className="mt-1 text-sm">{data.lipa_name}</p>}
          <p className="mt-2 font-semibold">
            {formatTZS(amount)} · {reference}
          </p>
        </div>
        {(!pending || editing) && selected && (
          <>
            <label className="mt-4 grid gap-1.5 text-sm font-medium">
              {L("Mobile money network", "Mtandao wa malipo")}
              <select
                className="h-10 w-full border border-input px-3"
                value={selected.name}
                onChange={(e) => setMethod(e.target.value)}
              >
                {data.payment_methods.map((p) => (
                  <option key={p.name}>{p.name}</option>
                ))}
              </select>
            </label>
            {selected.ussd && (
              <Button asChild className="mt-3 w-full text-sm">
                <a href={ussdHref(selected.ussd)} onClick={() => void copy()}>
                  <Phone /> {L("Dial", "Piga")} {selected.ussd}
                </a>
              </Button>
            )}
            <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
              {selected.steps.map((step, i) => (
                <li key={i}>
                  {step.replace(/the amount/i, "the amount " + amount.toLocaleString("en-US"))}
                </li>
              ))}
            </ol>
            {data.payment_note && (
              <p className="mt-3 whitespace-pre-line text-sm">{data.payment_note}</p>
            )}
          </>
        )}
      </div>
      <div className="min-w-0 border-t pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-6">
        {pending && !editing ? (
          <div role="status">
            <CheckCircle className="mb-3 text-primary" />
            <h2 className="text-xl font-medium">
              {L("Awaiting payment verification", "Inasubiri uthibitisho wa malipo")}
            </h2>
            <p className="mt-2 text-sm">
              {L(
                "Your transaction ID was sent to the administrator. Keep your SMS and do not pay again.",
                "Namba ya muamala imetumwa kwa msimamizi. Hifadhi SMS yako na usilipe tena.",
              )}
            </p>
            <Button variant="link" className="px-0" onClick={() => setEditing(true)}>
              {L("Correct transaction ID", "Sahihisha namba ya muamala")}
            </Button>
          </div>
        ) : (
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const id = receipt.trim().toUpperCase();
              if (selected && receiptPattern.test(id)) send.mutate({ id, network: selected.name });
            }}
          >
            <h2 className="text-xl font-medium">{L("Already paid?", "Umeshalipa?")}</h2>
            <p className="text-sm text-muted-foreground">
              {L(
                "Enter the transaction ID from your mobile money confirmation SMS. Never share your PIN or a one-time code.",
                "Weka namba ya muamala iliyo kwenye SMS ya uthibitisho wa malipo. Usitoe PIN au namba ya siri ya muda.",
              )}
            </p>
            <label className="grid gap-1.5 text-sm font-medium">
              {L("Transaction ID", "Namba ya muamala")}
              <Input
                value={receipt}
                onChange={(e) => setReceipt(e.target.value)}
                autoComplete="off"
                maxLength={32}
                required
              />
            </label>
            {receipt && !receiptPattern.test(receipt.trim().toUpperCase()) && (
              <p className="text-sm text-muted-foreground">
                {L(
                  "Use 6 to 32 letters, digits or hyphens.",
                  "Tumia herufi, tarakimu au vistari 6 hadi 32.",
                )}
              </p>
            )}
            <Button
              type="submit"
              disabled={
                !selected || !receiptPattern.test(receipt.trim().toUpperCase()) || send.isPending
              }
            >
              {send.isPending ? "…" : L("Submit for verification", "Tuma kwa uthibitisho")}
            </Button>
            {send.isError && (
              <p role="alert" className="text-sm text-destructive">
                {L(
                  "Could not submit. Please check the details and try again.",
                  "Haijatumwa. Hakiki taarifa kisha ujaribu tena.",
                )}
              </p>
            )}
            {editing && (
              <Button type="button" variant="ghost" onClick={() => setEditing(false)}>
                {L("Cancel", "Ghairi")}
              </Button>
            )}
          </form>
        )}
        <p className="mt-5 border-t pt-4 text-sm">
          {L(
            "PDF and Word downloads open here after the administrator verifies the payment. This page checks automatically.",
            "Utaweza kupakua PDF na Word hapa baada ya msimamizi kuthibitisha malipo. Ukurasa huu unakagua hali ya malipo moja kwa moja.",
          )}
        </p>
        <Button className="mt-3" variant="outline" disabled={checking} onClick={check}>
          {L("Check payment status", "Kagua hali ya malipo")}
        </Button>
      </div>
    </section>
  );
}
