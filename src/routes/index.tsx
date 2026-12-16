import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Eye, Mail, Phone } from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { categoriesQuery, formatTZS, getDocumentCategories } from "@/lib/queries";
import { Announcements } from "@/components/Announcements";
import { getLivePosts } from "@/lib/announcements";
import { useI18n } from "@/lib/i18n";

const SITE = "https://mwalimupdf.online";
const TITLE = "MwalimuPDF — Schemes of Work, Lesson Plans & Logbooks for Tanzanian Teachers";
const DESC =
  "Prepare full year documents. Create curriculum-aligned schemes of work, lesson plans and logbooks in minutes. Pay by M-Pesa, Airtel Money, Mixx by Yas or HaloPesa.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: SITE },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: SITE }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "MwalimuPDF",
          url: SITE,
          description: DESC,
        }),
      },
    ],
  }),
  // Send prices in the initial HTML. Client-side navigation can render immediately
  // while the Documents section refreshes independently.
  loader: async () => {
    if (typeof window !== "undefined") return null;
    const [categories, posts] = await Promise.all([
      getDocumentCategories(AbortSignal.timeout(3000)).catch(() => null),
      getLivePosts(AbortSignal.timeout(800)).catch(() => null),
    ]);
    return { categories, posts };
  },
  component: Index,
});

function Index() {
  const initial = Route.useLoaderData();
  const initialCategories = initial?.categories;
  const categories = useQuery({
    ...categoriesQuery,
    ...(initialCategories ? { initialData: initialCategories } : {}),
    queryFn: () => getDocumentCategories(AbortSignal.timeout(6000)),
    staleTime: 60_000,
    retry: false,
  });
  const cats = categories.data ?? [];
  const { lang } = useI18n();
  const sw = lang === "sw";
  const L = (en: string, s: string) => (sw ? s : en);
  const first = cats[0];
  const year = new Date().getFullYear();

  const steps = [
    {
      h: L("Fill in your details", "Jaza taarifa zako"),
      p: L(
        "Choose class, subject, school, teacher name and your timetable.",
        "Chagua darasa, somo, shule, jina la mwalimu na ratiba yako.",
      ),
    },
    {
      h: L("Check the preview", "Tazama hakiki"),
      p: L(
        "Check the first two watermarked pages for free.",
        "Hakiki kurasa mbili zenye alama ya maji bure.",
      ),
    },
    {
      h: L("Pay and download", "Lipa na pakua"),
      p: L(
        "Pay by mobile money, then download a clean PDF or Word file.",
        "Lipa kwa simu, kisha pakua PDF au Word safi.",
      ),
    },
  ];
  const benefits = [
    {
      h: L("Follows the curriculum", "Kulingana na mtaala"),
      p: L(
        "Content follows the competence-based syllabus and official formats.",
        "Maudhui yanafuata muhtasari na miundo rasmi.",
      ),
    },
    {
      h: L("Pay per document", "Lipa kwa nyaraka"),
      p: L(
        "No subscription. You only pay for what you create.",
        "Hakuna usajili wa kila mwezi. Unalipia unachotengeneza tu.",
      ),
    },
    {
      h: L("Saves preparation time", "Huokoa muda"),
      p: L(
        "A full term or year of documents in minutes.",
        "Nyaraka za muhula au mwaka mzima kwa dakika chache.",
      ),
    },
    {
      h: L("Your details on every page", "Taarifa zako kila ukurasa"),
      p: L(
        "Your school, name, timetable and student numbers appear throughout.",
        "Shule yako, jina, ratiba na idadi ya wanafunzi huonekana kote.",
      ),
    },
    {
      h: L("Primary to A-Level", "Msingi hadi Kidato cha Sita"),
      p: L(
        "Subjects from Darasa la Kwanza to Form Six.",
        "Masomo ya Darasa la Kwanza hadi Kidato cha Sita.",
      ),
    },
    {
      h: L("Recover your purchases", "Rudisha manunuzi"),
      p: L(
        "Get your documents back with your phone number and school name.",
        "Pata nyaraka zako kwa namba ya simu na jina la shule.",
      ),
    },
  ];
  const faqs = [
    {
      q: L("How are documents generated?", "Nyaraka zinatengenezwaje?"),
      a: L(
        "You pick your class, subject and timetable. The system arranges approved curriculum content into the school calendar weeks and official layouts automatically.",
        "Unachagua darasa, somo na ratiba. Mfumo hupanga maudhui ya mtaala yaliyoidhinishwa kwenye wiki za kalenda ya shule na miundo rasmi.",
      ),
    },
    {
      q: L("Which payment methods are accepted?", "Njia gani za malipo zinakubalika?"),
      a: L(
        "M-Pesa, Airtel Money, Mixx by Yas and HaloPesa via Lipa Namba. Payment steps are shown on the payment screen.",
        "M-Pesa, Airtel Money, Mixx by Yas na HaloPesa kupitia Lipa Namba. Hatua za kulipa zinaonyeshwa kwenye ukurasa wa malipo.",
      ),
    },
    {
      q: L("Can I see the document before paying?", "Naweza kuona nyaraka kabla ya kulipa?"),
      a: L(
        "Yes. Preview up to two watermarked pages, then pay from the same screen. Once an administrator verifies your payment, you can download the full PDF or Word document.",
        "Ndiyo. Hakiki hadi kurasa mbili zenye alama ya maji na ulipie hapo hapo. Msimamizi akithibitisha malipo, utapakua hati kamili ya PDF au Word.",
      ),
    },
    {
      q: L("Which subjects and classes are supported?", "Masomo na madarasa gani yapo?"),
      a: L(
        "Primary (Darasa la Kwanza – Saba), O-Level and A-Level subjects. Only subjects with uploaded content can be generated.",
        "Shule ya msingi (Darasa la Kwanza – Saba), Kidato cha Kwanza hadi Sita. Masomo yenye maudhui pekee ndiyo yanaweza kutengenezwa.",
      ),
    },
    {
      q: L("Do I need an account?", "Je, nahitaji akaunti?"),
      a: L(
        "No. You can create and pay as a guest. Signing in lets you see all your documents in one place.",
        "Hapana. Unaweza kutengeneza na kulipa bila akaunti. Kuingia hukuwezesha kuona nyaraka zako zote.",
      ),
    },
    {
      q: L("How do I recover a purchased document?", "Nitarudishaje nyaraka niliyonunua?"),
      a: L(
        "Open Recover purchase and enter the phone number you paid with and the school name you wrote on the document.",
        "Fungua Rudisha manunuzi na weka namba ya simu uliyolipia na jina la shule uliloandika.",
      ),
    },
    {
      q: L("How do I contact support?", "Nawasilianaje na huduma kwa wateja?"),
      a: L(
        "Call 0694 084 440 or 0620 625 058, or email burrajtz@gmail.com.",
        "Piga 0694 084 440 au 0620 625 058, au barua pepe burrajtz@gmail.com.",
      ),
    },
  ];
  const soon = [
    L("Examination generator", "Mitihani"),
    L("Teaching notes", "Noti za kufundishia"),
    L("PowerPoint slides", "Slaidi za PowerPoint"),
  ];
  const networks = ["M-Pesa", "Airtel Money", "Mixx by Yas", "HaloPesa"];

  return (
    <main className="home">
      <Announcements initial={initial?.posts ?? undefined} />
      <section className="hero">
        <div className="hero-copy">
          <h1>
            {sw ? (
              "Andaa nyaraka za mwaka mzima kwa dakika chache"
            ) : (
              <>
                A year of teaching,
                <br />
                planned in minutes.
              </>
            )}
          </h1>
          <p>
            {L("Create ", "Tengeneza ")}
            <Link to="/generate/$slug" params={{ slug: "scheme-of-work" }}>
              {L("schemes of work", "maazimio ya kazi")}
            </Link>
            ,{" "}
            <Link to="/generate/$slug" params={{ slug: "lesson-plan" }}>
              {L("lesson plans", "maandalio ya somo")}
            </Link>
            {L(" and ", " na ")}
            <Link to="/generate/$slug" params={{ slug: "logbook" }}>
              {L("logbooks", "daftarisi za somo")}
            </Link>
            {L(" aligned with Tanzania’s curriculum.", " kulingana na mtaala wa Tanzania.")}
          </p>
          <div className="hero-actions">
            <Button size="lg" asChild>
              <Link to="/" hash="tools">
                {L("Create a document", "Tengeneza nyaraka")}
                <ArrowRight />
              </Link>
            </Button>
            <Link className="text-link" to="/" hash="how-it-works">
              {L("How it works", "Jinsi inavyofanya kazi")}
            </Link>
          </div>
        </div>
        <div className="hero-photo">
          <img
            src="/teacher.webp"
            width="1536"
            height="1024"
            fetchPriority="high"
            alt={L(
              "A teacher preparing lessons at her classroom desk",
              "Mwalimu akiandaa masomo darasani",
            )}
          />
        </div>
      </section>
      <section id="tools" className="site-width home-block">
        <div id="pricing" className="tools-heading">
          <h2>{L("Choose a document", "Chagua nyaraka")}</h2>
          {cats.length > 0 && (
            <p>
              {L(
                "Preview two pages free. Pay to unlock the full document.",
                "Hakiki kurasa mbili bure. Lipa kufungua hati kamili.",
              )}
            </p>
          )}
        </div>
        {!cats.length &&
          (categories.isFetching ? (
            <p role="status" className="mt-2 text-sm text-muted-foreground">
              {L("Loading documents and prices…", "Inapakia nyaraka na bei…")}
            </p>
          ) : (
            <div role="status" className="mt-3 flex flex-wrap items-center gap-3 text-sm">
              <span>
                {L(
                  "Documents and prices are temporarily unavailable.",
                  "Nyaraka na bei hazipatikani kwa sasa.",
                )}
              </span>
              <Button size="sm" variant="outline" onClick={() => void categories.refetch()}>
                {L("Try again", "Jaribu tena")}
              </Button>
            </div>
          ))}
        <div className="products">
          {cats.map((c) => (
            <article key={c.id} className="product">
              <Link
                to="/generate/$slug"
                params={{ slug: c.slug }}
                className="product-art"
                data-layout={c.layout}
                aria-label={sw ? c.name_sw : c.name_en}
              >
                <img src={`/${c.layout}.svg`} alt="" width={600} height={340} />
              </Link>
              <div className="product-info">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3>{sw ? c.name_sw : c.name_en}</h3>
                  <span className="font-medium">{formatTZS(c.base_price_tzs)}</span>
                </div>
                <p className="mt-2 flex-1 text-muted-foreground">
                  {sw ? c.description_sw : c.description_en}
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button asChild>
                    <Link to="/generate/$slug" params={{ slug: c.slug }}>
                      {L("Create", "Tengeneza")}
                      <ArrowRight />
                    </Link>
                  </Button>
                  <Button variant="outline" asChild>
                    <Link to="/generate/$slug" params={{ slug: c.slug }}>
                      <Eye />
                      {L("Free preview", "Hakiki bure")}
                    </Link>
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 border-t pt-5 text-muted-foreground">
          <span className="font-medium text-foreground">
            {L("Coming soon", "Inakuja hivi karibuni")}
          </span>
          {soon.map((x) => (
            <span key={x}>{x}</span>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="steps">
        <div className="site-width home-block">
          <h2>{L("How it works", "Jinsi inavyofanya kazi")}</h2>
          <ol className="mt-9 grid gap-8 sm:grid-cols-3">
            {steps.map(({ h, p }, i) => (
              <li key={h} className="border-t border-black/35 pt-4">
                <p className="step-number">0{i + 1}</p>
                <h3 className="mt-1 font-semibold">{h}</h3>
                <p className="mt-2 text-muted-foreground">{p}</p>
              </li>
            ))}
          </ol>
          {first && (
            <p className="mt-8 text-muted-foreground">
              {L(
                "Want to see a sample? Start any document — the preview is free.",
                "Unataka kuona mfano? Anza nyaraka yoyote — hakiki ni bure.",
              )}{" "}
              <Link
                to="/generate/$slug"
                params={{ slug: first.slug }}
                className="font-medium text-primary underline underline-offset-4"
              >
                {L("Try it now", "Jaribu sasa")}
              </Link>
            </p>
          )}
        </div>
      </section>

      {/* Why */}
      <section id="about" className="site-width home-block">
        <h2>{L("Why MwalimuPDF", "Kwa nini MwalimuPDF")}</h2>
        <div className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.map(({ h, p }) => (
            <div key={h} className="border-t pt-4">
              <h3 className="font-semibold">{h}</h3>
              <p className="mt-2 text-muted-foreground">{p}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Payment + support */}
      <section className="support bg-muted">
        <div className="site-width home-block grid gap-10 lg:grid-cols-2">
          <div>
            <h2>{L("Pay with mobile money", "Lipa kwa simu")}</h2>
            <p className="mt-2 text-muted-foreground">
              {L(
                "Pay through Lipa Namba from any of these networks.",
                "Lipa kupitia Lipa Namba kwa mtandao wowote kati ya hii.",
              )}
            </p>
            <ul className="mt-4 grid grid-cols-2 gap-2">
              {networks.map((n) => (
                <li key={n} className="border-l-2 border-primary px-3 py-1.5 font-medium">
                  {n}
                </li>
              ))}
            </ul>
          </div>
          <div id="contact" className="scroll-mt-20">
            <h2>{L("Customer support", "Mawasiliano kwa wateja")}</h2>
            <div className="mt-4 flex flex-col gap-3">
              <a
                href="tel:0694084440"
                className="flex items-center gap-2 text-primary hover:underline"
              >
                <Phone className="size-4" />
                0694 084 440
              </a>
              <a
                href="tel:0620625058"
                className="flex items-center gap-2 text-primary hover:underline"
              >
                <Phone className="size-4" />
                0620 625 058
              </a>
              <a
                href="mailto:burrajtz@gmail.com"
                className="flex items-center gap-2 text-primary hover:underline"
              >
                <Mail className="size-4" />
                burrajtz@gmail.com
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section
        id="faq"
        className="site-width home-block grid items-start gap-x-8 lg:grid-cols-[1fr_1.6fr]"
      >
        <h2>{L("Frequently asked questions", "Maswali yanayoulizwa mara kwa mara")}</h2>
        <Accordion type="single" collapsible className="mt-4 lg:mt-0">
          {faqs.map((f, i) => (
            <AccordionItem key={i} value={`q${i}`}>
              <AccordionTrigger className="py-5 text-left text-lg">{f.q}</AccordionTrigger>
              <AccordionContent className="text-base text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* Footer */}
      <footer className="bg-black text-white">
        <div className="site-width grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-lg font-semibold">MwalimuPDF</p>
            <p className="mt-2 text-sm opacity-80">
              {L(
                "Teaching documents for Tanzanian teachers.",
                "Nyaraka za ufundishaji kwa walimu wa Tanzania.",
              )}
            </p>
          </div>
          <div>
            <p className="font-semibold">{L("Documents", "Nyaraka")}</p>
            <ul className="mt-2 space-y-1 text-sm opacity-90">
              {cats.map((c) => (
                <li key={c.id}>
                  <Link to="/generate/$slug" params={{ slug: c.slug }} className="hover:underline">
                    {sw ? c.name_sw : c.name_en}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-semibold">{L("Quick links", "Viungo")}</p>
            <ul className="mt-2 space-y-1 text-sm opacity-90">
              <li>
                <Link to="/recover" className="hover:underline">
                  {L("Recover purchase", "Rudisha manunuzi")}
                </Link>
              </li>
              <li>
                <Link to="/" hash="faq" className="hover:underline">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/auth" className="hover:underline">
                  {L("Sign in", "Ingia")}
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="font-semibold">{L("Support", "Msaada")}</p>
            <ul className="mt-2 space-y-1 text-sm opacity-90">
              <li>
                <a href="tel:0694084440" className="hover:underline">
                  0694 084 440
                </a>
              </li>
              <li>
                <a href="tel:0620625058" className="hover:underline">
                  0620 625 058
                </a>
              </li>
              <li>
                <a href="mailto:burrajtz@gmail.com" className="hover:underline">
                  burrajtz@gmail.com
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-primary-foreground/20">
          <p className="site-width py-5 text-xs opacity-80">
            © {year} MwalimuPDF. {L("All rights reserved.", "Haki zote zimehifadhiwa.")} ·{" "}
            {L("Privacy policy and terms coming soon", "Sera ya faragha na masharti zinakuja")}
          </p>
        </div>
      </footer>
    </main>
  );
}
