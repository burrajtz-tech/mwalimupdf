export type PaymentMethod = { name: string; ussd: string; steps: string[] };

export const MOBILE_NETWORKS = [
  { id: "mpesa", name: "M-Pesa" },
  { id: "airtel", name: "Airtel Money" },
  { id: "mixx", name: "Mixx by Yas" },
  { id: "halopesa", name: "HaloPesa" },
] as const;
export type MobileNetwork = (typeof MOBILE_NETWORKS)[number]["id"];

export const DEFAULT_PAYMENT_METHODS: PaymentMethod[] = [
  {
    name: "M-Pesa (Vodacom)",
    ussd: "*150*00#",
    steps: [
      "Dial *150*00#",
      "Choose 4: Lipa kwa M-Pesa",
      "Choose Lipa Namba / Weka namba ya kampuni",
      "Enter (paste) the Lipa Namba",
      "Enter the amount",
      "Enter your PIN and confirm",
    ],
  },
  {
    name: "Airtel Money",
    ussd: "*150*60#",
    steps: [
      "Dial *150*60#",
      "Choose 5: Lipa Bili / Make payments",
      "Choose Lipa Namba",
      "Enter (paste) the Lipa Namba",
      "Enter the amount",
      "Enter your PIN and confirm",
    ],
  },
  {
    name: "Mixx by Yas",
    ussd: "*150*01#",
    steps: [
      "Dial *150*01#",
      "Choose 4: Lipa Bili / Pay",
      "Choose Lipa Namba",
      "Enter (paste) the Lipa Namba",
      "Enter the amount",
      "Enter your PIN and confirm",
    ],
  },
  {
    name: "HaloPesa",
    ussd: "*150*88#",
    steps: [
      "Dial *150*88#",
      "Choose Lipa Bili / Pay merchant",
      "Choose Lipa Namba",
      "Enter (paste) the Lipa Namba",
      "Enter the amount",
      "Enter your PIN and confirm",
    ],
  },
];

/** Accepts stored jsonb; falls back to defaults when empty or malformed. */
export function normalizeMethods(v: unknown): PaymentMethod[] {
  if (!Array.isArray(v) || v.length === 0) return DEFAULT_PAYMENT_METHODS;
  const out = v
    .filter(
      (m): m is PaymentMethod =>
        !!m && typeof m === "object" && typeof (m as PaymentMethod).name === "string",
    )
    .map((m) => ({
      name: m.name,
      ussd: typeof m.ussd === "string" ? m.ussd : "",
      steps: Array.isArray(m.steps) ? m.steps.filter((s) => typeof s === "string") : [],
    }));
  return out.length ? out : DEFAULT_PAYMENT_METHODS;
}

/** tel: link for a USSD code; # must be encoded. */
export const ussdHref = (code: string) => "tel:" + code.replace(/\s/g, "").replace(/#/g, "%23");
