import { InfoFooter } from "@/components/InfoFooter";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpenCheck,
  CalendarDays,
  NotebookPen,
  ArrowRight,
  Eye,
  Mail,
  Phone,
} from "lucide-react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { settingsQuery, categoriesQuery, formatTZS, getDocumentCategories } from "@/lib/queries";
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
  const settings = useQuery(settingsQuery).data;
  const discount = settings?.bulk_discount ?? 0,
    minimum = settings?.bulk_minimum ?? 5;
  const cats = categories.data ?? [];
  const { lang } = useI18n();
  const sw = lang === "sw";
  const L = (en: string, s: string) => (sw ? s : en);

  const guide = (bulk: boolean) => (
    <details className="hero-guide">
      <summary className="text-link cursor-pointer">
        {L("How it works", "Jinsi inavyofanya kazi")}
      </summary>
      <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed">
        {(bulk
          ? [
              L(
                "Choose one teacher or a whole school, then select the school level.",
                "Chagua mwalimu mmoja au shule nzima na ngazi ya elimu.",
              ),
              L(
                "Review subjects for each class. Assign teachers or leave names blank.",
                "Hakiki masomo kwa kila darasa. Panga walimu au acha majina wazi.",
              ),
              L(
                "Choose document types, enter contact details and review the total.",
                "Chagua aina za nyaraka, jaza mawasiliano na hakiki jumla.",
              ),
              L(
                "Preview the order and pay once by Lipa Namba. After verification, download all Word files in one ZIP or individual PDFs.",
                "Hakiki na ulipie mara moja kwa Lipa Namba. Baada ya uthibitisho pakua faili za Word kwa ZIP au PDF moja moja.",
              ),
            ]
          : [
              L(
                "Choose a document type, class and subject.",
                "Chagua aina ya hati, darasa na somo.",
              ),
              L(
                "Enter school and teacher details. Add a timetable or textbook references if needed.",
                "Jaza taarifa za shule na mwalimu. Ongeza ratiba au vitabu ukihitaji.",
              ),
              L(
                "Review the topic order, enter your phone number and check the free preview.",
                "Hakiki mpangilio wa mada, weka simu yako na uhakiki hati bure.",
              ),
              L(
                "Pay by Lipa Namba and submit your transaction ID. Download PDF or Word after verification.",
                "Lipa kwa Lipa Namba na utume namba ya muamala. Pakua PDF au Word baada ya uthibitisho.",
              ),
            ]
        ).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ol>
    </details>
  );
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
    <>
      <main className="home">
        <Announcements initial={initial?.posts ?? undefined} />
        <section className="hero">
          <img className="hero-backdrop" alt="" src="/teacher.webp" fetchPriority="high" />
          <div className="hero-copy">
            <h1>
              {L(
                "Get your full year teaching documents in minutes",
                "Andaa nyaraka za mwaka mzima kwa dakika chache",
              )}
            </h1>
            <p>
              {L(
                "For one class and subject, create a ",
                "Chagua hati moja kwa darasa na somo kutoka ",
              )}
              <Link to="/generate/$slug" params={{ slug: "scheme-of-work" }}>
                {L("scheme of work", "azimio la kazi")}
              </Link>
              ,{" "}
              <Link to="/generate/$slug" params={{ slug: "lesson-plan" }}>
                {L("lesson plan", "andalio la somo")}
              </Link>
              {L(" or ", " au ")}
              <Link to="/generate/$slug" params={{ slug: "logbook" }}>
                {L("logbook", "daftarisi ya somo")}
              </Link>
              {L(". Preview it free before paying.", ". Hakiki bure kabla ya kulipa.")}
            </p>
            <div className="hero-actions">
              <Button size="lg" asChild>
                <a
                  href="#tools"
                  onClick={(event) => {
                    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                    const tools = document.getElementById("tools");
                    if (!tools) return;
                    event.preventDefault();
                    tools.focus({ preventScroll: true });
                    tools.scrollIntoView({
                      block: "start",
                      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
                        ? "instant"
                        : "smooth",
                    });
                  }}
                >
                  {L("Create a document", "Tengeneza nyaraka")}
                  <ArrowRight />
                </a>
              </Button>
              {guide(false)}
            </div>
            <div className="hero-bulk">
              <h2>{L("Bulk Generate Document", "Tengeneza nyaraka kwa pamoja")}</h2>
              <p>
                {L(
                  "One teacher or a whole school. Multiple classes and subjects, one payment.",
                  "Mwalimu mmoja au shule nzima. Madarasa na masomo mengi, malipo moja.",
                )}
              </p>
              {discount > 0 && (
                <p className="font-semibold text-primary">
                  {L(
                    discount + "% off the total price of " + minimum + " or more documents.",
                    "Punguzo la " + discount + "% kwa jumla ya nyaraka " + minimum + " au zaidi.",
                  )}
                </p>
              )}
              <div className="hero-actions">
                <Button asChild size="lg">
                  <Link to="/bulk">
                    {L("Create in bulk", "Tengeneza kwa pamoja")}
                    <ArrowRight />
                  </Link>
                </Button>
                {guide(true)}
              </div>
            </div>
            <Link className="text-link hero-recover" to="/recover">
              {L("Recover purchase", "Rejesha ununuzi")}
            </Link>
          </div>
        </section>
        <section
          id="tools"
          tabIndex={-1}
          aria-labelledby="document-choices"
          className="site-width home-block"
        >
          <div id="pricing" className="tools-heading">
            <h2 id="document-choices">{L("Choose a document", "Chagua nyaraka")}</h2>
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
                  {c.layout === "scheme_of_work" ? (
                    <CalendarDays aria-hidden />
                  ) : c.layout === "lesson_plan" ? (
                    <BookOpenCheck aria-hidden />
                  ) : (
                    <NotebookPen aria-hidden />
                  )}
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
                <AccordionContent className="text-base text-muted-foreground">
                  {f.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      </main>
      <InfoFooter />
    </>
  );
}
