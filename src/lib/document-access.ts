export type OrderAccess = { status: string; provider: string | null; paid_at?: string | null };

export function canDownload(order: OrderAccess) {
  return order.status === "paid" && order.provider !== "demo" && !!order.paid_at;
}

export function displayStatus(order: OrderAccess) {
  if (order.status === "exempt" || (order.status === "paid" && !canDownload(order)))
    return "pending";
  return order.status;
}

export const ACTIVITY_POLL = 30_000;

export function orderStage(
  order: OrderAccess & {
    previewed_at: string | null;
    checkout_at: string | null;
    payment_submitted_at: string | null;
  },
  now = Date.now(),
) {
  if (canDownload(order)) return "Paid";
  if (order.payment_submitted_at) return "Verify payment";
  if (
    order.checkout_at &&
    (!order.previewed_at || Date.parse(order.checkout_at) >= Date.parse(order.previewed_at))
  )
    return "Checkout started";
  if (order.previewed_at) {
    return now - Date.parse(order.previewed_at) < ACTIVITY_POLL * 2
      ? "Viewing preview"
      : "Previewed";
  }
  return "Pending";
}

// Mobile money transaction IDs contain letters or digits. Never ask for a PIN.
export const receiptPattern = /^[A-Z0-9][A-Z0-9-]{5,31}$/;
