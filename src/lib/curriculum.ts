// Mainland Tanzania. See CURRICULUM.md for editions, transition classes and sources.
// Registrations in Postgres remain authoritative after the initial import.
import type { Level } from "./subject-levels";

export const classes = [
  ...["Kwanza", "Pili", "Tatu", "Nne", "Tano", "Sita", "Saba"].map((n, i) => ({
    name: "Darasa la " + n,
    rank: i - 6,
    level: "Primary" as Level,
  })),
  ...["One", "Two", "Three", "Four", "Five", "Six"].map((n, i) => ({
    name: "Form " + n,
    rank: i + 1,
    level: (i < 4 ? "O-Level" : "A-Level") as Level,
  })),
];

export const groups = {
  sw: ["Kiswahili medium", "Shule za Kiswahili"],
  en: ["English medium", "Shule za Kiingereza"],
  core: ["Core subjects", "Masomo ya lazima"],
  religion: ["Religious education", "Elimu ya dini"],
  elective: ["Electives", "Masomo ya kuchagua"],
  advanced: ["Subject combinations", "Masomo ya tahasusi"],
  supporting: ["Other A-Level subjects", "Masomo mengine ya kidato cha V na VI"],
  vocational: ["Vocational subjects", "Masomo ya amali"],
  occupation: ["Trades and occupations", "Fani za amali"],
  legacy: ["Previous curriculum", "Mtaala wa awali"],
  school: ["School subjects", "Masomo ya shule"],
};
export type Group = keyof typeof groups;
type Row = {
  name: string;
  code: string;
  group: Group;
  field: string | undefined;
  alias: string | undefined;
  periods: number | undefined;
  klass: (typeof classes)[number];
};
export const curriculum: Row[] = [];
const lower = classes.slice(0, 2);
const upper = classes.slice(2, 6);
const ordinary = classes.slice(7, 11);
const advanced = classes.slice(11);

function register(
  grades: typeof classes,
  group: Group,
  name: string,
  code: string,
  periods?: number | number[],
  alias?: string,
  field?: string,
) {
  grades.forEach((klass, i) => {
    const count = Array.isArray(periods) ? periods[i] : periods;
    if (count === 0) return;
    curriculum.push({ name, code, group, klass, periods: count, alias, field });
  });
}

// Primary curriculum, Tables 5 and 6. Early competencies depend on teaching medium.
register(lower, "sw", "Kusoma", "KUS", 8, "Reading");
register(lower, "sw", "Kuandika", "KUA", 5, "Writing");
register(lower, "sw", "Kuhesabu", "KUH", 7, "Arithmetic · Hisabati");
register(lower, "sw", "English Language", "ENG", 6, "Basic English skills");
register(lower, "sw", "Kutunza Afya na Mazingira", "AFY", 2, "Care for Health and Environment");
register(
  lower,
  "sw",
  "Kuthamini Utamaduni, Sanaa na Michezo",
  "USM",
  2,
  "Culture, Arts and Sports",
);
register(lower, "en", "Listening and Speaking", "LIS", 3);
register(lower, "en", "Reading", "READ", 7);
register(lower, "en", "Writing", "WRITE", 5);
register(lower, "en", "Arithmetic", "ARITH", 7);
register(lower, "en", "Kiswahili", "KIS", 4, "Kumudu stadi za awali za Kiswahili");
register(lower, "en", "Appreciating Culture, Arts and Sports", "CAS", 2);
register(lower, "en", "Care for Health and Environment", "CHE", 2);
register(upper, "core", "Kiswahili", "KIS", 5);
register(upper, "core", "English Language", "ENG", [7, 7, 6, 6], "Kiingereza");
register(upper, "core", "Hisabati", "HIS", 6, "Mathematics");
register(upper, "core", "Sayansi", "SAY", 5, "Science");
register(upper, "core", "Jiografia na Mazingira", "JNM", 4, "Geography and Environment");
register(
  upper,
  "core",
  "Historia ya Tanzania na Maadili",
  "HTM",
  5,
  "Tanzanian History and Ethics",
);
register(upper, "core", "Sanaa na Michezo", "SAN", [4, 4, 5, 5], "Arts and Sports");
register(upper, "religion", "Elimu ya Dini", "DINI", 1, "Religious Education");
const languages = [
  ["French Language", "FRE", "Kifaransa"],
  ["Chinese Language", "CHN", "Kichina"],
  ["Arabic Language", "ARA", "Kiarabu"],
] as const;
for (const [name, code, alias] of languages) register(upper, "elective", name, code, 2, alias);

// The previous primary syllabus separates the two parts of the combined PSLE paper.
register(classes.slice(6, 7), "legacy", "Kiswahili", "KIS");
register(classes.slice(6, 7), "legacy", "English Language", "ENG", undefined, "Kiingereza");
register(classes.slice(6, 7), "legacy", "Hisabati", "HIS", undefined, "Mathematics");
for (const [name, code, alias] of [
  ["Maarifa ya Jamii", "MJ", "Social Studies"],
  ["Stadi za Kazi", "SZK", "Vocational Skills"],
  ["Uraia na Maadili", "UNM", "Civic and Moral Education"],
  ["Sayansi na Teknolojia", "ST", "Science and Technology"],
] as const)
  register(classes.slice(5, 7), "legacy", name, code, undefined, alias);

// Ordinary secondary general stream, Tables 6 and 7. A zero omits a class.
function general(
  name: string,
  code: string,
  first: number,
  last: number,
  alias?: string,
  core = false,
) {
  register(ordinary, core ? "core" : "elective", name, code, [first, first, last, last], alias);
}
general("Mathematics", "B/MATH", 5, 5, "Basic Mathematics", true);
general("Kiswahili", "KIS", 4, 4, undefined, true);
general("English Language", "ENG", 5, 5, "Kiingereza", true);
general("Business Studies", "BUS", 2, 4, undefined, true);
general("Geography", "GEO", 3, 4, "Jiografia", true);
general("Historia ya Tanzania na Maadili", "HTM", 2, 2, "Tanzanian History and Ethics", true);
general("Physics", "PHY", 3, 4);
general("Chemistry", "CHEM", 3, 4);
general("Biology", "BIO", 3, 4);
general("Agriculture", "AGR", 5, 5);
general("Computer Science", "CS", 2, 2);
general("Food and Human Nutrition", "FHN", 5, 5, "Food and Nutrition");
general("Sport Studies", "SPT", 4, 4, "Sports");
general("Textile and Garment Construction", "TGC", 5, 5, "Textiles");
general("Fine Art", "FA", 2, 2, "Fine Arts");
general("Theatre Arts", "TA", 2, 2, "Performing Arts");
general("Additional Mathematics", "ADD", 0, 4);
general("Literature in English", "LIT", 0, 2);
general("Fasihi ya Kiswahili", "FAS", 0, 2);
for (const [name, code, alias] of languages) general(name, code, 2, 2, alias);
general("Music", "MUS", 2, 2);
general("History", "HIST", 2, 3);
general("Book-keeping", "BK", 2, 4, "Bookkeeping · Book Keeping");
general("Bible Knowledge", "BKNO", 2, 2);
general("Elimu ya Dini ya Kiislamu", "EDK", 2, 2, "Islamic Knowledge");

// Ordinary secondary vocational stream, Tables 2 and 3. An occupation is a
// programme spanning the forms, not an additional subject every pupil studies.
export const fields: Record<string, string[]> = {
  "Electrical Engineering": [
    "Electrical Installation",
    "Bio-energy Installation",
    "Wind Power Plants Installation",
    "Solar Power Installation",
  ],
  "Mechanical Engineering": [
    "Welding and Metal Fabrication",
    "Refrigeration and Air Conditioning",
    "Fitter Machinist",
    "Fitter Mechanics",
    "Ginnery Fitting",
  ],
  "Civil Engineering": [
    "Masonry and Bricklaying",
    "Civil Drafting",
    "Boat Building",
    "Carpentry and Joinery with Metal Works",
    "Plumbing and Pipe Fitting",
    "Painting and Sign Writing",
    "Steel Fixing",
    "Well Drilling",
    "Wood Carving",
  ],
  "Automotive Engineering": [
    "Motor Vehicle Mechanics",
    "Auto-electric Mechanics",
    "Auto-body Repair",
    "Motorcycle Mechanics",
    "Agro-mechanics",
  ],
  "Electronics and Computer": [
    "Computer Programming",
    "Graphics Design",
    "Electronics",
    "Computer Maintenance",
    "Mobile Phone Maintenance",
    "Office Machines Maintenance",
    "Film and TV Production",
  ],
  "Transport and Logistics": ["Transport Operations", "Clearing and Forwarding"],
  "Clothing and Textile": [
    "Handloom Weaving",
    "Finishing Craft",
    "Basic Knitting",
    "Design, Sewing and Cloth Technology",
    "Leather Goods and Footwear",
  ],
  "Agriculture and Food Processing": [
    "Meat Processing and Technology",
    "Oil Seed Processing",
    "Animal Health and Production",
    "Horticultural Production",
    "Field Crop Production",
    "Wood Processing",
    "Beekeeping",
    "Fishing and Fish Processing",
    "Aquaculture and Fish Processing",
    "Seaweed Farming",
  ],
  "Hospitality and Tourism": [
    "Front Office Operations",
    "Housekeeping",
    "Food Production",
    "Food and Beverage Services and Sales",
    "Tour Guiding",
  ],
  "Commercial and Business Support Services": [
    "Business Operation Assistance",
    "Secretarial",
    "Insurance",
    "Wholesale and Retailing",
    "Geospatial Technology",
  ],
  Printing: ["Packaging Printing", "Screen Printing", "Binding and Print Finishing"],
  "Extraction and Processing of Minerals": [
    "Jewellery",
    "Salt Extraction",
    "Gemology (Gemstone Cutting, Polishing and Carving)",
  ],
  Cosmetology: ["Hair Dressing", "Beauty Therapy", "Fitness and Nutrition"],
  "Creative Arts": [
    "Acting",
    "Costume and Makeup Designs",
    "Ngoma Performance",
    "Music and Sound Technology",
    "Music Performance",
    "Carving",
    "Drawing and Painting",
    "Pottery and Ceramic",
    "Textile Design and Small-scale Printing",
    "Art and Design",
  ],
  Sports: ["Football Performance", "Netball Performance", "Track Events Performance"],
};
for (const [i, [field, occupations]] of Object.entries(fields).entries()) {
  occupations.forEach((name, j) =>
    register(
      ordinary,
      "occupation",
      name,
      "V" + (i + 1) + "." + (j + 1),
      undefined,
      undefined,
      field,
    ),
  );
}
for (const [name, code] of [
  ["Life Skills", "LS"],
  ["Computer Application", "CA"],
  ["Technical Drawing", "TD"],
  ["Engineering Science", "ES"],
  ["Textile and Colour Chemistry", "TCC"],
  ["Animal Science", "AS"],
  ["Basic Soil Science", "BSS"],
  ["Basic Bee Science", "BBS"],
  ["Introduction to Wood Anatomy", "IWA"],
  ["Aquaculture and Fish Science", "AFS"],
  ["Tourism", "TOUR"],
] as const)
  register(ordinary, "vocational", name, code);

// Forms V–VI. Reuse shared subject records across levels. The combination
// listings call principal Mathematics "Mathematics" and Business Studies "Business".
for (const name of [
  "History",
  "Geography",
  "Kiswahili",
  "English Language",
  "French Language",
  "Arabic Language",
  "Chinese Language",
  "Fasihi ya Kiswahili",
  "Literature in English",
  "Business Studies",
  "Computer Science",
  "Physics",
  "Chemistry",
  "Biology",
  "Agriculture",
  "Food and Human Nutrition",
  "Music",
  "Sport Studies",
  "Theatre Arts",
  "Fine Art",
  "Textile and Garment Construction",
  "Tourism",
  "Bible Knowledge",
  "Elimu ya Dini ya Kiislamu",
]) {
  const subject = curriculum.find((r) => r.name === name && r.klass.level === "O-Level")!;
  register(advanced, "advanced", name, subject.code, undefined, subject.alias);
}
register(advanced, "advanced", "Economics", "ECON");
register(advanced, "advanced", "Accountancy", "ACC");
register(advanced, "advanced", "Advanced Mathematics", "AMATH");
register(advanced, "supporting", "Basic Applied Mathematics", "BAM");
register(advanced, "supporting", "Academic Communication", "AC");
register(
  advanced,
  "supporting",
  "Historia ya Tanzania na Maadili",
  "HTM",
  undefined,
  "Tanzanian History and Ethics",
);

// Overlapping cohorts can still use the earlier titles.
register(ordinary.slice(2), "legacy", "Civics", "CIV");
register(ordinary.slice(2), "legacy", "Basic Mathematics", "BM");
for (const [name, code] of [
  ["Commerce", "COM"],
  ["Information and Computer Studies", "ICS"],
  ["Physical Education", "PE"],
] as const)
  register(classes.slice(9), "legacy", name, code);
for (const [name, code] of [
  ["General Studies", "GS"],
  ["Education", "EDU"],
  ["Divinity", "DIV"],
  ["Islamic Knowledge", "IK"],
] as const)
  register(advanced, "legacy", name, code);

// Separate Standard records let schools maintain books and periods independently.
export const englishPrimary = ["One", "Two", "Three", "Four", "Five", "Six", "Seven"].map(
  (n, i) => ({
    name: "Standard " + n,
    rank: i + 7,
    level: "Primary" as Level,
  }),
);
classes.push(...englishPrimary);
const translations: Record<string, [string, string]> = {
  Hisabati: ["Mathematics", "B/MATH"],
  Sayansi: ["Science", "SCI"],
  "Jiografia na Mazingira": ["Geography and Environment", "GEOENV"],
  "Sanaa na Michezo": ["Arts and Sports", "ARTSP"],
  "Elimu ya Dini": ["Religious Education", "RELED"],
  "Maarifa ya Jamii": ["Social Studies", "SOCST"],
  "Stadi za Kazi": ["Vocational Skills", "VOCSK"],
  "Uraia na Maadili": ["Civic and Moral Education", "CME"],
  "Sayansi na Teknolojia": ["Science and Technology", "SCITECH"],
};
for (const entry of [...curriculum]) {
  if (entry.klass.level !== "Primary" || entry.group === "sw") continue;
  const grade = englishPrimary[entry.klass.rank + 6]!;
  const translated = translations[entry.name];
  register(
    [grade],
    entry.group,
    translated?.[0] ?? entry.name,
    translated?.[1] ?? entry.code,
    entry.periods,
    translated ? entry.name : entry.alias,
  );
}

const index = new Map(curriculum.map((row) => [row.name + "|" + row.klass.name, row]));
export function classification(name: string, klass: string) {
  return index.get(name + "|" + klass);
}

type Catalog = {
  classes: { id: string; name: string; level: string }[];
  subjects: { id: string; name: string; code: string | null; registered_class_ids: string[] }[];
};
export function subjectOptions(catalog: Catalog, level: Level, classId: string) {
  const grades = catalog.classes.filter((c) => c.level === level && (!classId || classId === c.id));
  return catalog.subjects.flatMap((s) => {
    const matches = grades.filter((c) => s.registered_class_ids.includes(c.id));
    if (!matches.length) return [];
    const tags = matches.map((c) => classification(s.name, c.name));
    const group = tags.some((t) => t?.group === "core") ? "core" : (tags[0]?.group ?? "school");
    const alias = tags.find((t) => t?.alias)?.alias;
    return [{ id: s.id, name: s.name, group, alias, field: tags[0]?.field, code: s.code }];
  });
}
export type SubjectOption = ReturnType<typeof subjectOptions>[number];

// A registration count includes alternative pathways, not the pupil's workload.
export function selectionSummary(options: SubjectOption[], sw: boolean) {
  const count = (...keys: Group[]) => options.filter((o) => keys.includes(o.group)).length;
  const previous = count("legacy");
  const vocational = count("occupation", "vocational");
  const other = options.length - previous - vocational;
  return [
    ...(count("sw", "en") === options.length && options.length
      ? [
          [count("sw"), sw ? "kwa Kiswahili" : "Kiswahili medium"],
          [count("en"), sw ? "kwa Kiingereza" : "English medium"],
        ]
      : [[other, vocational ? (sw ? "ya jumla" : "general") : sw ? "masomo" : "subjects"]]),
    [vocational, sw ? "ya amali" : "vocational"],
    [previous, sw ? "ya mtaala wa awali" : "previous curriculum"],
  ]
    .filter(([n]) => n)
    .map((parts) => parts.join(" "))
    .join(" · ");
}
