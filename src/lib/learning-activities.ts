import { specificSequence, studyUnits } from "./task-sequences.ts";
// Generate a sequence once per learning activity. Every document consumes
// the same learner tasks. No changes are written to the source syllabus.
export const stripNumbering = (s: string) =>
  s.replace(/^\s*(\(?[a-z]\)|\d+(\.\d+)*\.?)\s+/i, "").trim();
const lower = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0]!.toLowerCase() + s.slice(1) : s);
export function cleanTopic(text: string) {
  return stripNumbering(text)
    .replace(/[.\s]+$/, "")
    .trim();
}

function subjectsOfStudy(activity: string, sw: boolean): string[] {
  const cleaned = cleanTopic(activity);
  const bracket = cleaned.match(/\(([^()]{7,})\)\s*$/)?.[1];
  const root = (bracket ? cleaned.slice(0, cleaned.lastIndexOf("(")) : cleaned).trim();
  const description = root
    .replace(
      sw
        ? /^(?:kueleza|kufafanua|kuchambua|kubaini|kujadili|kuainisha|kutambua|kutathmini|kuelezea|kubainisha|kulinganisha|kuhakiki)\s+/i
        : /^(?:describe|explore|explain|identify|discuss|define|compare|analyse|evaluate|examine|investigate|assess|interpret|outline|recognise|state|list|mention|differentiate|distinguish)\s+(?:(?:between|the)\s+)?/i,
      "",
    )
    .replace(/^(?:basic |fundamental )?(?:concepts?|tenets|aspects|principles) of (?:the )?/i, "")
    .replace(/^dhana ya /i, "");
  const topic = lower(description || root || cleaned);
  if (!bracket || !/[,;]/.test(bracket) || /\d,\d|[=<>]/.test(bracket)) return [topic];
  const parts = bracket
    .replace(/^(?:e\.g\.|mf\.|target)[:,]?\s*/i, "")
    .split(/[,;]\s+/)
    .map((x) => x.replace(/^(?:and|or|na|au)\s+/i, "").trim());
  if (
    parts.length < 2 ||
    parts.some((x) => x.length < 3 || x.length > 85 || /^(etc\.?|n\.k\.?)$/i.test(x))
  )
    return [topic];
  return [...new Set(parts)].map((v) => {
    const part = lower(v);
    if (part.toLowerCase().includes(topic.toLowerCase())) return part;
    if (sw && /^(maana|umuhimu|aina|sifa|mifano)$/.test(part))
      return part + " " + (part === "umuhimu" ? "wa " : "ya ") + topic;
    if (
      !sw &&
      /^(meaning|origin|shape|size|types|branches|importance|scope|characteristics|functions|principles|features|uses|advantages|disadvantages)$/.test(
        part,
      )
    )
      return part + " of " + topic;
    if (part.length < 22 && topic.length < 52) return topic + " (" + part + ")";
    return part;
  });
}

export type Task = { activity: string; topic: string; evidence: string };
export function learningTask(
  main: string,
  index: number,
  count: number,
  sw: boolean,
  criterion = "",
): Task {
  const sports = main.match(/^(Describe|Play) .*selected sports.*?\(([^)]+)\)/i);
  if (sports) {
    const games = sports[2]!.split(/(?:, | and |; | or )/).map((x) => x.replace(/^optional /, ""));
    const game = games[Math.floor((index * games.length) / count)]!;
    const part = Math.floor((index * games.length) / count);
    const local = index - Math.ceil((part * count) / games.length);
    const drills = /^play/i.test(main)
      ? [
          "Demonstrate the starting position",
          "Practise a basic movement",
          "Perform the movement with a partner",
          "Combine two skills in sequence",
          "Apply a rule in a short practice",
          "Adjust technique after peer feedback",
          "Demonstrate a safe practice routine",
          "Evaluate a performance and practise the correction",
          "Demonstrate control in a new situation",
        ]
      : [
          "Identify the equipment",
          "Describe a basic technique",
          "Explain the sequence of a movement",
          "Identify one playing rule",
          "Explain how a rule affects play",
          "Identify a common safety risk",
          "Match a precaution to a risk",
          "Compare two examples of technique",
          "Explain how to correct one common fault",
        ];
    return {
      topic: game,
      activity: drills[local % drills.length] + " for " + game + ".",
      evidence:
        "The learner can " + lower(drills[local % drills.length]!) + " correctly for " + game + ".",
    };
  }
  const planned = specificSequence(main, index, count, sw);
  if (planned) return planned;
  const parts = studyUnits(main) ?? subjectsOfStudy(main, sw);
  const unit = Math.floor((index * parts.length) / count);
  const start = Math.ceil((unit * count) / parts.length);
  const end = Math.ceil(((unit + 1) * count) / parts.length);
  const topic = parts
    .slice(unit, Math.max(unit + 1, Math.floor(((index + 1) * parts.length) / count)))
    .join(", ");
  const span = end - start;
  const within = index - start;
  const core = cleanTopic(main);
  const target =
    /^(?:use|prepare|carry|perform|apply|write|read|listen|create|play|construct|translate|ku[a-z]+) /i.test(
      topic,
    )
      ? "“" + topic + "”"
      : topic;
  // A single meeting retains the syllabus action, including practical verbs.
  if (count === 1 || (parts.length === 1 && index === count - 1)) {
    const fallback = sw
      ? "Kazi inaonesha hatua sahihi na matokeo yanayolingana na maelekezo."
      : "The work demonstrates the requested skill correctly and includes a relevant example.";
    return {
      topic,
      activity: core + ".",
      evidence: criterion.length <= 210 && criterion.trim() ? criterion : fallback,
    };
  }
  const phases: [string, string][] = sw
    ? [
        [
          "Kutaja mifano miwili kuhusu " + target + ".",
          "Mifano miwili inayohusiana na mada imetajwa kwa usahihi.",
        ],
        [
          "Kueleza " + target + " kwa maneno yako ukitumia mfano mmoja.",
          "Maelezo yanaonesha maana sahihi na mfano unaoifafanua.",
        ],
        [
          "Kuonesha kwa mchoro au vitendo ulichojifunza kuhusu " + target + ".",
          "Mchoro au onesho linabainisha mambo mawili kwa usahihi.",
        ],
        [
          "Kulinganisha mifano miwili kuhusu " + target + " na kueleza tofauti moja.",
          "Tofauti moja sahihi imeelezwa na kuthibitishwa kwa mifano yote miwili.",
        ],
        [
          "Kuchambua kosa katika mfano kuhusu " + target + " na kulirekebisha.",
          "Kosa limebainishwa, limerekebishwa na sababu imetolewa.",
        ],
        [
          "Kutetea jibu kuhusu " + target + " kwa kutumia hoja mbili.",
          "Hoja mbili zinazohusiana na swali zinathibitisha jibu.",
        ],
        [
          "Kubuni kazi fupi kuhusu " + target + " na kueleza namna ya kuihakiki.",
          "Kazi mpya inatumia ujuzi husika na ina kigezo cha kuihakiki.",
        ],
      ]
    : [
        [
          "Identify two examples related to " + target + ".",
          "Two relevant examples are identified correctly.",
        ],
        [
          "Explain " + target + " in your own words using one example.",
          "The explanation is accurate and supported by a relevant example.",
        ],
        [
          "Illustrate " + target + " with a labelled diagram or demonstration.",
          "The illustration or demonstration shows two relevant features correctly.",
        ],
        [
          "Compare two examples of " + target + " and explain one difference.",
          "One accurate difference is justified using both examples.",
        ],
        [
          "Find and correct an error in a worked example about " + target + ".",
          "The error is located and the correction is justified.",
        ],
        [
          "Defend a conclusion about " + target + " using two pieces of evidence.",
          "Both pieces of evidence are relevant and support the conclusion.",
        ],
        [
          "Design a short task about " + target + " and show how to check the result.",
          "The new task applies the skill correctly and includes a workable check.",
        ],
      ];
  const contexts = sw
    ? [
        "darasani",
        "nyumbani",
        "shuleni",
        "katika jamii",
        "sokoni",
        "wakati wa kazi ya kikundi",
        "katika mazingira mapya",
        "katika kazi binafsi",
      ]
    : [
        "in class",
        "at home",
        "at school",
        "in the community",
        "at a local market",
        "in a group project",
        "in an unfamiliar setting",
        "in independent work",
      ];
  if (
    !sw &&
    /^prepare and maintain|^prepare operating|^use accounting packages|^classify costs/i.test(
      main,
    ) &&
    studyUnits(main)
  ) {
    const examples = [
      "a shop",
      "a wholesaler",
      "a small manufacturer",
      "a service provider",
      "a new trading period",
      "a revised set of balances",
    ];
    const business = examples[within % examples.length];
    const actions = [
      [
        "Identify the source figures needed for " + topic + ".",
        "Each required figure is traced to a supporting record.",
      ],
      [
        "Prepare a worked example of " + topic + " for " + business + ".",
        "The calculation uses the correct source figures and shows each step.",
      ],
      [
        "Check " + topic + " against the records for " + business + ".",
        "The totals agree with the records or a specific difference is identified.",
      ],
      [
        "Correct a discrepancy in " + topic + " and explain its effect.",
        "The correction is supported by a reconciliation or a revised calculation.",
      ],
      [
        "Interpret " + topic + " and recommend one action for " + business + ".",
        "The recommendation follows from a correctly interpreted result.",
      ],
    ];
    const a = actions[span === 1 ? 1 : Math.round((within * 4) / (span - 1))]!;
    return { topic, activity: a[0]!, evidence: a[1]! };
  }
  const phase = span === 1 ? 1 : Math.round((within * Math.min(6, span)) / Math.max(span - 1, 1));
  const [prompt, evidence] = phases[phase]!;
  const offset =
    within - Math.max(0, Math.ceil(((phase - 0.5) * (span - 1)) / (phases.length - 1)));
  const context = span > phases.length && offset > 0 ? contexts[offset % contexts.length] : "";
  return {
    topic,
    activity: context ? prompt.slice(0, -1) + " " + context + "." : prompt,
    evidence: evidence!,
  };
}
