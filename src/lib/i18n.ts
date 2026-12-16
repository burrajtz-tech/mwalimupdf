import { createContext, useContext } from "react";

export type Lang = "en" | "sw";
export const dict = {
  home: { en: "Home", sw: "Nyumbani" },
  heroTitle: {
    en: "Get your full year teaching documents.",
    sw: "Pata nyaraka zako za ufundishaji za mwaka mzima.",
  },
  tagline: {
    en: "Your Academic Documents, Generated Automatically.",
    sw: "Nyaraka Zako za Kitaaluma, Zinatengenezwa Kiotomatiki.",
  },
  heroSub: {
    en: "Everything you need in a few clicks. Pay TZS 2,000 to 5,000 per document by mobile money (M-Pesa, Airtel Money, Mixx by Yas, HaloPesa).",
    sw: "Kila unachohitaji kwa kubofya mara chache. Lipa TZS 2,000 hadi 5,000 kwa kila nyaraka kwa simu (M-Pesa, Airtel Money, Mixx by Yas, HaloPesa).",
  },
  chooseDoc: { en: "Choose a document", sw: "Chagua nyaraka" },
  start: { en: "Start", sw: "Anza" },
  myDocs: { en: "My documents", sw: "Nyaraka zangu" },
  recover: { en: "Recover a purchase", sw: "Rejesha ununuzi" },
  signIn: { en: "Sign in", sw: "Ingia" },
  signOut: { en: "Sign out", sw: "Toka" },
  admin: { en: "Admin", sw: "Msimamizi" },
  teacher: { en: "Teacher's name", sw: "Jina la mwalimu" },
  school: { en: "School's name", sw: "Jina la shule" },
  subject: { en: "Subject", sw: "Somo" },
  klass: { en: "Class / Form", sw: "Kidato" },
  year: { en: "Academic year", sw: "Mwaka wa masomo" },
  phone: { en: "Mobile number", sw: "Namba ya simu" },
  email: { en: "Email (optional)", sw: "Barua pepe (si lazima)" },
  next: { en: "Next", sw: "Endelea" },
  back: { en: "Back", sw: "Rudi" },
  arrangement: { en: "Topic arrangement", sw: "Mpangilio wa mada" },
  defaultArr: { en: "Default order", sw: "Mpangilio wa kawaida" },
  customArr: { en: "Custom order", sw: "Mpangilio wangu" },
  generate: { en: "Generate preview", sw: "Tengeneza hakiki" },
  pay: { en: "Pay TZS", sw: "Lipa TZS" },
  download: { en: "Download PDF", sw: "Pakua PDF" },
  noContent: {
    en: "No content is available yet for this subject and class.",
    sw: "Bado hakuna maudhui ya somo hili kwa darasa au kidato ulichochagua.",
  },
} satisfies Record<string, Record<Lang, string>>;
export type Key = keyof typeof dict;

export const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: Key) => string }>(
  {
    lang: "en",
    setLang: () => {},
    t: (k) => dict[k].en,
  },
);

export const useI18n = () => useContext(Ctx);
