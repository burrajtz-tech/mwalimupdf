import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Mail, Phone } from "lucide-react";
import { InfoFooter } from "@/components/InfoFooter";
import { groups, pages } from "@/lib/footer-pages";
import { useI18n } from "@/lib/i18n";

export const Route = createFileRoute("/info/$page")({
  loader: ({ params }) => {
    const index = pages.findIndex((p) => p.slug === params.page);
    if (index < 0) throw notFound();
    return index;
  },
  head: ({ loaderData }) => ({
    meta: [{ title: (pages[loaderData ?? -1]?.title[0] ?? "Information") + " — MwalimuPDF" }],
  }),
  component: Information,
});
function Information() {
  const { lang } = useI18n(),
    i = lang === "sw" ? 1 : 0;
  const page = pages[Route.useLoaderData()]!;
  const email = "burrajtz@gmail.com";
  const contact = page.group === 2 || ["contact", "help", "refund"].includes(page.slug);
  return (
    <>
      <main className="site-width">
        <article className="mx-auto max-w-3xl py-10 sm:py-16">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
          >
            <ArrowLeft size={16} />
            {i ? "Mwanzo" : "Home"}
          </Link>
          <p className="mt-10 mb-2 text-sm font-semibold text-primary">{groups[page.group]![i]}</p>
          <h1 className="page-title">{page.title[i]}</h1>
          {page.sections.map(([heading, body]) => (
            <section className="mt-8" key={heading[0]}>
              <h2 className="text-xl font-semibold tracking-tight">{heading[i]}</h2>
              <p className="mt-2 text-base leading-7 text-[#374151]">{body[i]}</p>
            </section>
          ))}
          {["help", "faq"].includes(page.slug) && (
            <Link to="/recover" className="mt-5 inline-block text-primary hover:underline">
              {i ? "Rejesha ununuzi" : "Recover purchase"} →
            </Link>
          )}
          {contact && (
            <section className="mt-9 rounded-2xl bg-secondary p-6">
              <h2 className="mb-3 text-lg font-semibold">
                {i ? "Huduma kwa wateja" : "Customer support"}
              </h2>
              <div className="flex flex-wrap gap-x-6 gap-y-4 text-sm font-medium text-primary">
                <a
                  className="flex items-center gap-2 hover:underline"
                  href={
                    "mailto:" +
                    email +
                    "?subject=" +
                    encodeURIComponent("MwalimuPDF – " + page.title[i])
                  }
                >
                  <Mail size={17} />
                  {email}
                </a>
                {["0694 084 440", "0620 625 058"].map((n) => (
                  <a
                    className="flex items-center gap-2 hover:underline"
                    key={n}
                    href={"tel:" + n.replaceAll(" ", "")}
                  >
                    <Phone size={17} />
                    {n}
                  </a>
                ))}
              </div>
              {page.group === 2 && (
                <p className="mt-4 text-sm">
                  {i
                    ? "Kiungo cha barua pepe hufungua programu yako ya barua. Tuma ujumbe kutoka humo."
                    : "The email link opens your mail app. Send your request from there."}
                </p>
              )}
            </section>
          )}
        </article>
      </main>
      <InfoFooter />
    </>
  );
}
