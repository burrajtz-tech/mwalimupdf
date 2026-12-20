// Vite embeds public variables into JavaScript. Never print or accept private keys here.
export function validatePublicConfig(config: Record<string, string>) {
  const endpoint = config["VITE_SUPABASE_URL"] ?? "";
  const key = config["VITE_SUPABASE_PUBLISHABLE_KEY"] ?? "";
  const url = URL.canParse(endpoint) ? new URL(endpoint) : null;
  if (!url || url.protocol !== "https:" || url.origin !== endpoint) {
    throw new Error("Set VITE_SUPABASE_URL to an HTTPS project origin without a trailing slash.");
  }
  if (/(^|\.)lovable\.cloud\.?$/i.test(url.hostname)) {
    throw new Error("VITE_SUPABASE_URL must use the independent backend authorized for Pages.");
  }
  let legacyAnon = false;
  if (key.split(".").length === 3) {
    try {
      const claims = JSON.parse(Buffer.from(key.split(".")[1]!, "base64url").toString("utf8"));
      legacyAnon = claims.role === "anon";
    } catch {
      /* Reject malformed JWTs without logging their contents. */
    }
  }
  if (!legacyAnon && !/^sb_publishable_[a-zA-Z0-9_-]{16,}$/.test(key)) {
    throw new Error(
      "VITE_SUPABASE_PUBLISHABLE_KEY must be a Supabase publishable key or legacy anon JWT.",
    );
  }
  for (const name of Object.keys(config)) {
    if (!["VITE_SUPABASE_URL", "VITE_SUPABASE_PUBLISHABLE_KEY", "VITE_BACKEND"].includes(name)) {
      throw new Error(
        "Remove unrecognized VITE_ variables. Only public Supabase settings and backend selection are supported.",
      );
    }
  }
}
