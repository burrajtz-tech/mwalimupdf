import { Link } from "@tanstack/react-router";
import { useI18n } from "@/lib/i18n";
import { groups, pages } from "@/lib/footer-pages";

export function InfoFooter() {
  const { lang } = useI18n();
  const i = lang === "sw" ? 1 : 0;
  return (
    <footer id="footer" className="bg-[#f5f5f7] text-[#374151]">
      <div className="site-width">
        <div className="grid gap-x-8 gap-y-7 py-10 sm:grid-cols-2 lg:grid-cols-[1.1fr_1fr_1fr_1.25fr] lg:py-14">
          <div>
            <p className="text-xl font-semibold tracking-tight">MwalimuPDF</p>
            <p className="mt-2 max-w-60 text-sm leading-relaxed">
              {i
                ? "Zana huru za kidijitali kwa waelimishaji wa Tanzania."
                : "Independent digital tools for Tanzanian educators."}
            </p>
          </div>
          {groups.map((group, g) => (
            <nav key={group[0]} aria-label={group[i]}>
              <h2 className="mb-2 text-base font-semibold">{group[i]}</h2>
              <ul className="text-sm leading-relaxed">
                {pages
                  .filter((p) => p.group === g)
                  .map((p, k) => (
                    <li key={p.slug} className={g === 2 ? "inline" : ""}>
                      {g === 2 && k > 0 && (
                        <span aria-hidden="true" className="mx-2">
                          ·
                        </span>
                      )}
                      <Link
                        className="inline-block py-1.5 hover:underline underline-offset-4 focus-visible:underline"
                        to="/info/$page"
                        params={{ page: p.slug }}
                      >
                        {p.title[i]}
                      </Link>
                    </li>
                  ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="border-t border-[#d7dce2] py-6 text-[13px] leading-relaxed">
          <p>
            {i
              ? "MwalimuPDF ni jukwaa huru lisilohusishwa na mamlaka yoyote ya elimu ya serikali."
              : "MwalimuPDF is an independent platform and is not affiliated with any government education authority."}
          </p>
          <p className="mt-1">
            © 2026 MwalimuPDF.{" "}
            {i
              ? "Haki zote za maudhui asilia ya jukwaa zimehifadhiwa."
              : "All rights reserved in original platform content."}
          </p>
        </div>
      </div>
    </footer>
  );
}
