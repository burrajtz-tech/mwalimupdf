import { useState } from "react";
import { Link, useNavigate, useRouter } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Globe, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useI18n } from "@/lib/i18n";

export function SiteHeader() {
  const { t, lang, setLang } = useI18n();
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const router = useRouter();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const sw = lang === "sw";
  const signOut = async () => {
    await supabase.auth.signOut();
    qc.clear();
    await router.invalidate();
    navigate({ to: "/" });
  };
  const item = "site-link";
  const links = (close?: () => void) => (
    <>
      <Link
        to="/"
        activeOptions={{ exact: true, includeHash: true }}
        onClick={close}
        className={item}
      >
        {t("home")}
      </Link>
      <Link
        to="/"
        activeOptions={{ exact: true, includeHash: true }}
        hash="tools"
        onClick={close}
        className={item}
      >
        {sw ? "Huduma" : "Teaching Tools"}
      </Link>
      <Link
        to="/"
        activeOptions={{ exact: true, includeHash: true }}
        hash="pricing"
        onClick={close}
        className={item}
      >
        {sw ? "Bei" : "Pricing"}
      </Link>
      {user ? (
        <Link to="/dashboard" onClick={close} className={item}>
          {t("myDocs")}
        </Link>
      ) : (
        <Link to="/recover" onClick={close} className={item}>
          {t("recover")}
        </Link>
      )}
      <Link
        to="/"
        activeOptions={{ exact: true, includeHash: true }}
        hash="about"
        onClick={close}
        className={item}
      >
        {sw ? "Kuhusu" : "About Us"}
      </Link>
      <Link
        to="/"
        activeOptions={{ exact: true, includeHash: true }}
        hash="contact"
        onClick={close}
        className={item}
      >
        {sw ? "Mawasiliano" : "Contact Us"}
      </Link>
      {isAdmin && (
        <Link to="/admin" onClick={close} className={item}>
          {t("admin")}
        </Link>
      )}
    </>
  );
  const actions = (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setLang(sw ? "en" : "sw")}
        aria-label="Switch language"
      >
        <Globe aria-hidden strokeWidth={1.7} />
        {sw ? "EN" : "SW"}
      </Button>
      {user ? (
        <Button size="sm" variant="outline" onClick={signOut}>
          {t("signOut")}
        </Button>
      ) : (
        <Button className="h-10 px-6" asChild>
          <Link to="/auth">{t("signIn")}</Link>
        </Button>
      )}
    </>
  );
  return (
    <header className="no-print site-header sticky top-0 z-30 bg-white">
      <div className="site-width flex h-16 items-center justify-between gap-2 min-[1120px]:h-[78px]">
        <Link to="/" className="flex min-w-0 items-center gap-2">
          <img src="/mark.svg" alt="" width={42} height={39} className="w-9 shrink-0 sm:w-[42px]" />
          <span className="brand-name truncate">
            Mwalimu<span className="text-primary">PDF</span>
          </span>
        </Link>
        <nav aria-label="Main" className="site-nav hidden h-full min-[1120px]:flex">
          {links()}
        </nav>
        <div className="hidden items-center gap-3 min-[1120px]:flex">{actions}</div>
        <div className="flex items-center min-[1120px]:hidden">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLang(sw ? "en" : "sw")}
            aria-label="Switch language"
          >
            <Globe aria-hidden strokeWidth={1.7} />
            {sw ? "EN" : "SW"}
          </Button>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" aria-label="Open menu">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-72 overflow-y-auto">
              <SheetHeader>
                <SheetTitle>MwalimuPDF</SheetTitle>
              </SheetHeader>
              <nav aria-label="Mobile" className="mt-2 flex flex-col divide-y px-4">
                {links(() => setOpen(false))}
              </nav>
              <div className="mt-4 px-4">
                {user ? (
                  <Button
                    className="w-full"
                    variant="outline"
                    onClick={() => {
                      setOpen(false);
                      signOut();
                    }}
                  >
                    {t("signOut")}
                  </Button>
                ) : (
                  <Button className="w-full" asChild>
                    <Link to="/auth" onClick={() => setOpen(false)}>
                      {t("signIn")}
                    </Link>
                  </Button>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
