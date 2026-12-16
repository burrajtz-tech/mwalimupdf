// The training example uses 5, 20, 10 and 5 minutes. Keep the stored
// "Realization" key for compatibility with weekly Excel imports.
export const STAGES = ["Introduction", "Competence development", "Design", "Realization"] as const;

export function iddrMinutes(total: number) {
  const first = Math.round(total / 8);
  const design = Math.round(total / 4);
  const last = Math.min(first, total - first - design);
  return [first, total - first - design - last, design, last];
}

export type Step = { teach: string; learn: string; assess: string };
export type Sequence = Record<(typeof STAGES)[number], Step>;
export type TeachingPlan = {
  activity: string;
  resources: string;
  methods: string;
  tools: string;
  steps: Sequence;
};
export function step(teach: string, learn: string, assess: string): Step {
  return { teach, learn, assess };
}

// Adapt the training example only to its own learning activity. It contains
// neither the example school's details nor any assumed student performance.
export function sportSafety(): TeachingPlan {
  return {
    activity: "Explain safety practices in sports and the risks they reduce.",
    resources:
      "Picture of a boda boda rider wearing a helmet, shin guards, gloves, sport cards and a safety video or pictures.",
    methods: "Picture discussion, group demonstration and paired observation",
    tools: "Oral questions, equipment matching checklist and individual sport card",
    steps: {
      Introduction: step(
        "Show the picture of the boda boda rider. Ask what the helmet protects and why the rider wears it.",
        "Identify the helmet and predict what might happen without it.",
        "The learner links the helmet to protection against head injury.",
      ),
      "Competence development": step(
        "Give groups gloves and shin guards. Show a clip or pictures of players and ask pairs to identify safe practices.",
        "Match each item to a sport and a body part. Explain to a partner how a practice in the pictures reduces risk.",
        "Each pair correctly matches two items to their protective functions and explains one safety practice.",
      ),
      Design: step(
        "Ask groups to choose a game played locally and prepare a safety check for the school team.",
        "Name the game, identify two risks and propose one precaution for each. Exchange checks with another group.",
        "Both precautions address actual risks in the named game.",
      ),
      Realization: step(
        "Give each learner a sport card. Ask for one safety practice and its purpose. Correct any unsafe advice immediately.",
        "Explain the practice independently. Check your answer against a peer’s example and revise it if needed.",
        "The learner independently explains a suitable precaution and the risk it reduces for the sport on the card.",
      ),
    },
  };
}

export function orientationPlan(
  activity: string,
  subject: string,
  sw: boolean,
  resources: string,
): TeachingPlan {
  return {
    activity,
    resources,
    methods: sw
      ? "Maswali ya mdomo, kazi binafsi na majadiliano ya jozi"
      : "Oral questions, individual diagnostic task and paired discussion",
    tools: sw ? "Zoezi la awali na orodha hakiki ya stadi" : "Baseline task and skills checklist",
    steps: sw
      ? {
          Introduction: step(
            "Uliza ni stadi gani za " + subject + " wanafunzi wamewahi kutumia.",
            "Taja uzoefu mmoja na swali moja ulilo nalo.",
            "Mwanafunzi anaeleza uzoefu wake na kubainisha anachotaka kujua.",
          ),
          "Competence development": step(
            "Toa kazi bila kuonesha jibu. Rekodi stadi anazoweza kutumia kila mwanafunzi bila msaada.",
            activity + ". Fanya kazi mwenyewe.",
            "Kazi inaonesha hatua alizoweza kufanya mwanafunzi mwenyewe na alizokwama.",
          ),
          Design: step(
            "Toa mfano mwingine wa shuleni. Wape wanafunzi nafasi ya kulinganisha mbinu zao.",
            "Fanyeni kazi kwa jozi na mweleze jinsi mlivyotumia stadi hiyo katika mfano mpya.",
            "Kila jozi inatumia stadi hiyo tena na kueleza hatua moja.",
          ),
          Realization: step(
            "Rudisha kazi na toa pendekezo moja kwa kila mwanafunzi.",
            "Pitia kazi yako ya awali. Rekebisha sehemu moja na taja stadi utakayofanyia mazoezi.",
            "Mwanafunzi anabaini hatua moja ya kuboresha kazi yake.",
          ),
        }
      : {
          Introduction: step(
            "Ask where learners have already used a skill from " + subject + ".",
            "Share a prior experience and ask one question.",
            "Each learner identifies a familiar skill or a question to investigate.",
          ),
          "Competence development": step(
            "Give the starting task without modelling an answer. Record what each learner does independently.",
            activity + ". Work independently.",
            "The response shows which steps the learner completes without help and where support is needed.",
          ),
          Design: step(
            "Give pairs a new school situation requiring the same skill. Ask learners to take turns explaining their approaches.",
            "Apply the skill to the new situation. Compare approaches with a partner.",
            "The pair applies the skill again and explains one choice.",
          ),
          Realization: step(
            "Return the starting task with one specific suggestion. Ask for an individual goal.",
            "Revisit the original response, correct one part and name a skill to practise.",
            "The learner identifies a specific improvement supported by the baseline work.",
          ),
        },
  };
}

// Classroom examples for the opening activities in the two advanced workbooks.
export function accountingCase(partnership: boolean): TeachingPlan {
  if (partnership)
    return {
      activity:
        "Distinguish dissolution from amalgamation using the plans of two local partnerships.",
      methods: "Case study, paired comparison and oral presentation",
      resources: "Two partnership case cards, sample agreements and a comparison chart.",
      tools: "Classification checklist and individual written justification",
      steps: {
        Introduction: step(
          "Read a notice announcing the closure of a partnership. Ask whether its business will continue.",
          "Predict two possible outcomes and explain one.",
          "The learner distinguishes the partners’ agreement from the business activity.",
        ),
        "Competence development": step(
          "Give pairs one case in which partners wind up and another in which two firms combine. Ask what happens to assets and liabilities.",
          "Compare the agreements, classify each event and explain the consequences for each firm.",
          "Both events are classified correctly with evidence from the agreements.",
        ),
        Design: step(
          "Ask groups to draft a notice to suppliers for one of the firms.",
          "Describe the change and state who will deal with outstanding balances. Check a second group’s notice.",
          "The notice explains the effect on suppliers consistently with the chosen case.",
        ),
        Realization: step(
          "Give an unfamiliar case. Ask learners to justify their classification individually and review one another’s evidence.",
          "Name the event, cite one fact and revise your explanation after feedback.",
          "The learner correctly distinguishes dissolution from amalgamation and cites a relevant fact.",
        ),
      },
    };
  return {
    activity:
      "Explain how financial statements help a lender and an owner make different decisions.",
    methods: "Case study, paired analysis and role play",
    resources: "Sample financial statements for a shop, an owner card and a lender card.",
    tools: "Oral questions, decision checklist and individual exit slip",
    steps: {
      Introduction: step(
        "A shop reports a profit but has little cash. Ask whether it can repay a loan today.",
        "Predict whether the shop can pay and name the information you need.",
        "The prediction identifies a need for evidence about cash or debts.",
      ),
      "Competence development": step(
        "Give pairs a shop’s statements and assign the roles of owner and lender. Ask each to select information for a decision.",
        "Find one relevant figure for each user. Explain what the figure tells that user.",
        "Each user is linked to an appropriate figure and a distinct decision.",
      ),
      Design: step(
        "A supplier is considering a credit sale to the shop. Ask pairs to draft advice for the supplier.",
        "Select evidence on the shop’s ability to pay and defend your recommendation to another pair.",
        "The advice links the credit decision to relevant financial information.",
      ),
      Realization: step(
        "Ask for an individual exit slip comparing the owner and lender. Give feedback on any confusion between cash and profit.",
        "Write one decision for each user. Check the supporting figures against the statements.",
        "Two distinct decisions are explained using appropriate figures from the statements.",
      ),
    },
  };
}

export function sentenceCase(): TeachingPlan {
  return {
    activity:
      "Construct a compound sentence and a complex sentence with correct subject–verb agreement.",
    methods: "Guided reading, sentence building and peer editing",
    resources: "Clause cards, a short school notice and an editing checklist.",
    tools: "Sentence checklist and an individual editing task",
    steps: {
      Introduction: step(
        "Write “The player trains every day” and “The players trains every day”. Ask which verbs fit the subjects in a school notice.",
        "Underline each subject and suggest a suitable verb form. Explain the choice.",
        "The learner locates the subjects and identifies the mismatch in the second sentence.",
      ),
      "Competence development": step(
        "Give pairs clause cards. Model joining two clauses with “and”, then invite a different link using “because”.",
        "Build both sentence types. Read them aloud and explain the verb form in each clause.",
        "One compound and one complex sentence are formed with matching subjects and verbs.",
      ),
      Design: step(
        "Ask groups to turn a sports notice into an announcement for parents. Change the subject from one player to several.",
        "Rewrite the announcement, adjust the verbs and explain how the linking words affect meaning.",
        "The new announcement preserves the message and uses the correct plural forms.",
      ),
      Realization: step(
        "Ask each learner for two fresh sentences. Give feedback using the checklist.",
        "Write one of each type, underline each subject and check the verbs with a partner.",
        "Both sentence types have appropriate word order and correct subject–verb agreement.",
      ),
    },
  };
}

export function romanNumerals(): TeachingPlan {
  return {
    activity: "Kuoanisha alama I, V na X na namba 1, 5 na 10.",
    resources: "Saa yenye namba za Kirumi, kadi za I, V na X, vijiti na kadi za 1, 5 na 10.",
    methods: "Uchunguzi wa saa, mazoezi ya jozi na mchezo wa kadi",
    tools: "Maswali ya mdomo, orodha hakiki ya uoanishaji na zoezi binafsi",
    steps: {
      Introduction: step(
        "Onesha saa yenye namba za Kirumi. Uliza ni alama gani inaonesha saa moja, tano na kumi.",
        "Chunguza saa na utaje alama unazozitambua. Eleza ulivyozitambua.",
        "Mwanafunzi anatambua angalau alama moja na kueleza mahali ilipo kwenye saa.",
      ),
      "Competence development": step(
        "Gawa vijiti na kadi kwa jozi. Onesha mfano wa kuoanisha kijiti kimoja na I. Waombe wanafunzi wahakiki makadirio yao ya awali.",
        "Panga mafungu ya kijiti kimoja, vijiti vitano na vijiti kumi. Oanisha kila fungu na kadi ya Kirumi na ya kawaida.",
        "Mafungu yote matatu yameoanishwa na alama na namba sahihi.",
      ),
      Design: step(
        "Kila kikundi kitengeneze alama za madawati matatu darasani kwa kutumia namba za Kirumi.",
        "Chora mpangilio wa madawati. Andika I, V na X kwenye madawati yanayohusika na uhakiki kazi ya kikundi kingine.",
        "Madawati ya kwanza, tano na kumi yamepewa alama sahihi.",
      ),
      Realization: step(
        "Changanya kadi za namba. Mwombe kila mwanafunzi aoanishe kadi bila msaada kisha toa mrejesho.",
        "Oanisha kadi zako. Linganisha na saa na urekebishe kosa ukiliona.",
        "Mwanafunzi anaoanisha I na 1, V na 5 na X na 10 kwa usahihi.",
      ),
    },
  };
}
