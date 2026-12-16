// Suggested subtasks for extended syllabus activities. Each entry names the
// work a learner can demonstrate. No attainment is assumed.
const sequences: [RegExp, string[]][] = [
  [
    /conceptual framework of accounting/i,
    [
      "Explain why an owner and a lender need financial statements",
      "Match each statement to a decision it can support",
      "Compare the information needs of two users of a shop’s accounts",
      "Identify relevant information and check whether it faithfully represents a transaction",
      "Justify which of two financial reports is more useful to a potential investor",
    ],
  ],
  [
    /^describe.*dissolution and amalgamation/i,
    [
      "Distinguish dissolution from amalgamation in two case studies",
      "Identify two reasons why partners might dissolve a firm",
      "Explain why two partnerships might agree to combine",
      "Compare the effects of closure and amalgamation on creditors",
      "Arrange the steps for winding up a firm in the correct order",
      "Identify the assets and liabilities to transfer to a realisation account",
      "Explain how disposal proceeds affect the gain or loss on realisation",
      "Show how partners share a realisation loss under an agreement",
      "Compare the opening positions of the partners in a combined firm",
      "Justify a recommendation to dissolve or combine two firms using the supplied records",
    ],
  ],
  [
    /^construct sentences.*subject.verb agreement/i,
    [
      "Construct compound and complex sentences with correct subject–verb agreement",
      "Match verbs to singular and plural subjects in a school announcement",
      "Reorder clauses and punctuate a compound sentence without changing its meaning",
      "Edit a short notice for agreement and read the corrected sentences aloud",
    ],
  ],
  [
    /necessity of word order/i,
    [
      "Identify the subject and object in two sentences",
      "Rearrange words to form a statement and a question",
      "Explain how changing word order affects meaning",
      "Justify a revision that removes ambiguity from a notice",
    ],
  ],
  [
    /concept and scope of geography/i,
    [
      "Classify local features as physical or human features",
      "Explain how physical and human geography differ using one example of each",
      "Match three local questions to the branches of geography that investigate them",
      "Explain how geographic information can guide the location of a new school",
      "Show how geography and another subject help explain a local environmental issue",
    ],
  ],
  [
    /concept of physics/i,
    [
      "Explain what physics studies using two everyday observations",
      "Classify observations by branch of physics and describe a link to another subject",
    ],
  ],
  [
    /concepts of sports, games/i,
    [
      "Distinguish free play from an organised game",
      "Name the features that make a game a sport",
      "Compare everyday physical activity with planned exercise",
      "Classify four familiar activities and justify the choices",
      "Explain two benefits of regular exercise",
      "Relate a sporting activity to a principle from another subject",
      "Prepare a weekly activity plan and explain its health benefits",
    ],
  ],
  [
    /basic tenets of safety in sports/i,
    [
      "Identify hazards on a school playing field",
      "Explain how inspecting the playing surface reduces risk",
      "Match protective equipment to the body parts it protects",
      "Compare the safety requirements of two familiar games",
      "Demonstrate a pre-game safety inspection",
      "Design a safety checklist for a school match",
      "Explain the risks reduced by two safety practices",
    ],
  ],
  [
    /namba za kirumi/i,
    [
      "Kuoanisha alama I, V na X na namba 1, 5 na 10",
      "Kusoma namba za Kirumi kwenye saa",
      "Kuandika namba 4, 9, 14 na 19 kwa alama za Kirumi",
      "Kulinganisha thamani za L, C, D na M",
      "Kubadili namba za Kirumi hadi M kuwa namba za kawaida",
      "Kusahihisha makosa ya mpangilio wa alama za Kirumi",
    ],
  ],
  [
    /thamani ya tarakimu katika namba nzima/i,
    [
      "Kutaja nafasi ya kila tarakimu kwa kutumia kadi",
      "Kuonesha mamia, makumi na mamoja kwenye abakasi",
      "Kueleza thamani ya tarakimu moja katika nafasi mbili tofauti",
      "Kuandika namba kama jumla ya thamani za tarakimu zake",
      "Kuunda namba mbili tofauti kwa kutumia tarakimu zilezile",
      "Kusahihisha kosa la thamani ya tarakimu katika namba iliyoandikwa",
    ],
  ],
];

// A short list of practice settings keeps extended tasks anchored in the
// topic instead of repeatedly quoting a complete syllabus sentence.
const units: [RegExp, string][] = [
  [
    /accounting for inventories/i,
    "types of inventory|stock valuation methods|stock estimation|inventory insurance claims",
  ],
  [/accounting of payroll/i, "forms of remuneration|gross pay|deductions from pay|net pay"],
  [/accounting of investments/i, "investment terminology|types of investments|investment income"],
  [
    /accounting of businesses operating with branches/i,
    "branch operations|dependent and independent branches|transactions between branches",
  ],
  [/accounting of royalties/i, "royalty agreements|types of royalty|royalty terminology"],
  [
    /accounting of non-current assets/i,
    "types of non-current assets|asset valuation|depreciation|asset disposal",
  ],
  [
    /accounting of hire purchases/i,
    "hire purchase agreements|instalments and interest|rights and obligations of each party",
  ],
  [
    /records related to inventories/i,
    "perpetual inventory records|periodic stock counts|FIFO stock cards|LIFO stock cards|weighted average costs",
  ],
  [
    /records related to payroll/i,
    "gross pay|payroll deductions|net pay|payroll summaries|payroll journal entries",
  ],
  [
    /records related to equity/i,
    "share price quotations|share acquisition costs|proceeds on disposal|returns on investments",
  ],
  [
    /records related to businesses/i,
    "dependent branch accounts|independent branch accounts|head office entries|interbranch reconciliations",
  ],
  [
    /records related to royalties/i,
    "royalty calculations|minimum rent|the lessor’s records|the lessee’s records",
  ],
  [
    /records related to non-current/i,
    "initial asset valuation|depreciation schedules|carrying amounts|disposal entries",
  ],
  [
    /records related to hire/i,
    "purchase deposits|instalment schedules|vendor ledger entries|purchaser ledger entries",
  ],
  [
    /impact of using different inventory/i,
    "closing stock values|cost of goods sold|gross profit|reported financial position",
  ],
  [/suspense account/i, "trial balance differences|correction journals|suspense account balances"],
  [
    /impact of various accounting errors/i,
    "errors of commission|errors of principle|errors of original entry|transposition errors",
  ],
  [
    /^describe.*relating to companies/i,
    "types of companies|reserves|retained earnings|dividends|issues of share capital",
  ],
  [
    /^describe.*cost and management accounting/i,
    "cost classification|contribution margin|cost–volume–profit assumptions|limits of break-even analysis",
  ],
  [
    /^describe.*analysis and interpretation/i,
    "objectives of financial analysis|analysis techniques|categories of ratios|limitations of ratios",
  ],
  [
    /^prepare.*dissolution and amalgamation/i,
    "pre-dissolution balances|the realisation account|settlement of liabilities|partners’ capital accounts|closing cash entries|asset transfers|opening balances of the combined firm",
  ],
  [
    /^prepare.*limited companies/i,
    "share issue entries|profit or loss|other comprehensive income|financial position|cash flows|changes in equity",
  ],
  [
    /^classify costs/i,
    "fixed and variable costs|unit contribution|break-even quantity|break-even revenue|target quantity|target revenue",
  ],
  [
    /operating budgets/i,
    "sales budgets|production budgets|purchases budgets|direct labour budgets|overhead budgets|master budgets",
  ],
  [
    /code of ethics for accountants/i,
    "integrity|objectivity|competence and due care|confidentiality|professional behaviour",
  ],
  [
    /accounting packages/i,
    "entering financial statement data|profitability ratios|liquidity ratios|efficiency ratios|financial leverage ratios|interpretation of software outputs",
  ],
  [
    /field-?\s*specific vocabular/i,
    "scientific vocabulary|commercial vocabulary|agricultural vocabulary",
  ],
  [
    /implied meanings/i,
    "context clues|implied meanings in conversation|implied meanings in writing",
  ],
  [
    /^write various reports/i,
    "the purpose of a report|report structure|evidence and findings|recommendations",
  ],
  [
    /^make presentations/i,
    "audience needs|organising key points|supporting examples|delivery and questions",
  ],
  [
    /^use e-mails/i,
    "professional emails|fax messages|professional platforms|online application forms",
  ],
  [
    /^write project proposals/i,
    "a project problem|a project proposal|a report of project findings",
  ],
  [/^write references/i, "in-text citations|a reference list|reference management software"],
  [
    /online research interviews/i,
    "interview questions|consent and privacy|recording interview responses",
  ],
  [/basic databases/i, "database coverage|search filters|the reliability of results"],
  [/multimedia devices/i, "presentation visuals|audio clarity|slide delivery"],
  [
    /^present project proposals/i,
    "the proposed problem|the project method|presentation of findings",
  ],
  [
    /^interpret complex illustrations/i,
    "keys and labels|patterns in diagrams|interpretation of figures",
  ],
  [
    /^use complex illustrations/i,
    "selecting a figure|labelling and captioning|explaining a figure in a report",
  ],
  [
    /^describe the earth \(/i,
    "the origin of the Earth|evidence for the shape of the Earth|the size of the Earth|the Earth’s position in the solar system|rotation and day and night|revolution and seasons|parallels of latitude|meridians of longitude",
  ],
  [
    /major features of the earth/i,
    "continents|oceans|mountains and plateaux|plains and valleys|large inland water bodies|vegetation zones",
  ],
  [
    /linear programming/i,
    "decision variables|linear constraints|the feasible region|the objective function|corner points|the optimal solution",
  ],
];

export function studyUnits(main: string) {
  return units.find(([pattern]) => pattern.test(main))?.[1].split("|");
}
export function specificSequence(main: string, index: number, count: number, sw: boolean) {
  const series = sequences.find(([pattern]) => pattern.test(main))?.[1];
  if (!series) return;
  const selected = Math.round((index * (series.length - 1)) / Math.max(1, count - 1));
  const phrase = series[selected]!;
  const mode =
    index - Math.max(0, Math.ceil(((selected - 0.5) * (count - 1)) / (series.length - 1)));
  const extra =
    mode > 0
      ? (sw
          ? [" kwa mfano wa darasani", " kwa mfano mpya", " bila msaada"]
          : [" using a worked example", " in a new case", " independently"])[(mode - 1) % 3]
      : "";
  return {
    topic: phrase,
    activity: phrase + extra + ".",
    evidence: sw
      ? "Mwanafunzi anaonesha jinsi ya " +
        phrase[0]!.toLowerCase() +
        phrase.slice(1) +
        " kwa usahihi."
      : "The learner can " + phrase[0]!.toLowerCase() + phrase.slice(1) + " accurately.",
  };
}
