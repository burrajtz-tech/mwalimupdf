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
      "Choose merchant payments",
      "Choose Lipa Namba",
      "Enter (paste) the Lipa Namba",
      "Enter the amount",
      "Check the merchant name and amount before confirming on your phone",
    ],
  },
  {
    name: "Airtel Money",
    ussd: "*150*60#",
    steps: [
      "Dial *150*60#",
      "Choose merchant payments",
      "Choose Lipa Namba",
      "Enter (paste) the Lipa Namba",
      "Enter the amount",
      "Check the merchant name and amount before confirming on your phone",
    ],
  },
  {
    name: "Mixx by Yas",
    ussd: "*150*01#",
    steps: [
      "Dial *150*01#",
      "Choose merchant payments",
      "Choose Lipa Namba",
      "Enter (paste) the Lipa Namba",
      "Enter the amount",
      "Check the merchant name and amount before confirming on your phone",
    ],
  },
  {
    name: "HaloPesa",
    ussd: "*150*88#",
    steps: [
      "Dial *150*88#",
      "Choose merchant payments",
      "Choose Lipa Namba",
      "Enter (paste) the Lipa Namba",
      "Enter the amount",
      "Check the merchant name and amount before confirming on your phone",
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

// Prefixes indicate the original operator. Ported numbers need a manual choice.
export function detectNetwork(phone: string): MobileNetwork | "" {
  const digits = phone.replace(/[\s()-]/g, "").replace(/^(?:\+?255|0)/, "");
  if (!/^\d{2,9}$/.test(digits)) return "";
  const code = digits.slice(0, 2);
  if (["74", "75", "76", "79"].includes(code)) return "mpesa";
  if (["60", "66", "68", "69", "78"].includes(code)) return "airtel";
  if (["65", "67", "70", "71", "77"].includes(code)) return "mixx";
  if (["61", "62"].includes(code)) return "halopesa";
  return "";
}

export function lipaInstructions(value: unknown) {
  const saved = normalizeMethods(value);
  return DEFAULT_PAYMENT_METHODS.map((method) => {
    const existing = saved.find((m) => m.name === method.name);
    return existing && /^\*[\d*]+#$/.test(existing.ussd) ? existing : method;
  });
}
