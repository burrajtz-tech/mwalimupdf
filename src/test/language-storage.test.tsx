import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@/components/I18nProvider";
import { useI18n } from "@/lib/i18n";

function SwitchLanguage() {
  const { lang, setLang, t } = useI18n();
  return <button onClick={() => setLang(lang === "en" ? "sw" : "en")}>{t("home")}</button>;
}

describe("Home page language", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.removeItem("md-lang");
    document.documentElement.lang = "en";
  });

  it("keeps rendering and switching languages when a browser blocks storage", () => {
    vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
      throw new DOMException("Storage is blocked", "SecurityError");
    });
    render(
      <I18nProvider>
        <SwitchLanguage />
      </I18nProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Home" }));
    expect(screen.getByRole("button", { name: "Nyumbani" })).toBeVisible();
  });

  it("continues saving preferences when storage is available", () => {
    localStorage.setItem("md-lang", "sw");
    render(
      <I18nProvider>
        <SwitchLanguage />
      </I18nProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Nyumbani" }));
    expect(localStorage.getItem("md-lang")).toBe("en");
  });
});
