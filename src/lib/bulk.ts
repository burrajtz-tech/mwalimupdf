export type Assignment = { teacher_name: string; class_id: string; subject_id: string };
export type Batch = {
  mode: "teacher" | "school";
  discount: number;
  subtotal: number;
  items: (Assignment & { category_id: string })[];
};
export function batchOf(options: unknown) {
  const b = (options as { bulk?: Batch } | null)?.bulk;
  return b && Array.isArray(b.items) && b.items.length >= 2 ? b : undefined;
}
export function bulkQuote(
  rows: Assignment[],
  types: { id: string; base_price_tzs: number }[],
  discount: number,
  minimum = 5,
) {
  const subtotal = rows.length * types.reduce((sum, c) => sum + c.base_price_tzs, 0);
  const count = rows.length * types.length;
  const savings = count >= minimum ? Math.round((subtotal * discount) / 100) : 0;
  const unique = new Set(
    rows.map((r) =>
      JSON.stringify([
        r.teacher_name.trim().replace(/\s+/g, " ").toLowerCase(),
        r.class_id,
        r.subject_id,
      ]),
    ),
  );
  return {
    subtotal,
    savings,
    total: subtotal - savings,
    count,
    duplicate: unique.size !== rows.length,
  };
}
