import { useEffect, useState, type ReactNode } from "react";
import { Ctx, dict, type Lang } from "@/lib/i18n";

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("md-lang");
      if (saved === "sw" || saved === "en") setLangState(saved);
    } catch {
      // Some embedded browsers block storage. Keep the default language.
    }
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const setLang = (l: Lang) => {
    setLangState(l);
    try {
      window.localStorage.setItem("md-lang", l);
    } catch {
      // The language switch still works for the current visit.
    }
  };
  return <Ctx.Provider value={{ lang, setLang, t: (k) => dict[k][lang] }}>{children}</Ctx.Provider>;
}
