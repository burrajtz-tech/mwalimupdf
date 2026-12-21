import { checkedPreview, type PreviewInput } from "./preview-pages.server";

// Pages has no DOM. Use the operator's private Node instance of this generator.
// Both values are runtime secrets. Never accept the destination from a user.
export async function renderPreview(props: PreviewInput) {
  const target = process.env["PDF_RENDERER_URL"];
  const key = process.env["PDF_RENDERER_SECRET"];
  if (
    !target ||
    !key ||
    key.length < 32 ||
    !URL.canParse(target) ||
    new URL(target).protocol !== "https:"
  ) {
    console.error("Private PDF renderer is not configured.");
    throw new Error("PDF preview unavailable.");
  }
  try {
    const response = await fetch(new URL("/internal/preview", target), {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
      redirect: "manual",
      signal: AbortSignal.timeout(50000),
      body: JSON.stringify(props),
    });
    if (!response.ok) throw new Error();
    return checkedPreview(await response.json());
  } catch {
    throw new Error("PDF preview unavailable.");
  }
}
