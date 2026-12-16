import type { ImportRow } from "./content-import";
import { cleanTopic, learningTask, type Task } from "./learning-activities.ts";
import {
  romanNumerals,
  accountingCase,
  orientationPlan,
  sentenceCase,
  sportSafety,
  step,
  type TeachingPlan,
} from "./iddr.ts";
export { stripNumbering } from "./learning-activities.ts";

type Source = Pick<
  ImportRow,
  "specific_competence" | "main_activity" | "specific_activities" | "resources"
> &
  Partial<ImportRow>;
function approach(subject: string, sw: boolean, early: boolean) {
  if (/mathematics|hisabati|arithmetic|kuhesabu/i.test(subject))
    return sw
      ? {
          method: "Vitu halisi, michoro na alama za hisabati",
          tools: "Orodha hakiki ya hatua na zoezi binafsi",
          kit: "Vihesabio, kadi za namba na karatasi",
          investigate: "Tumia vitu halisi, chora mfano na uhusishe mchoro na alama za kihisabati.",
          apply: "Toa swali la shuleni lenye namba tofauti. Uliza ni hatua gani itabadilika.",
          create: "Tengeneza mchoro wa swali, tafuta jibu na ulithibitishe kwa njia nyingine.",
          criterion: "Mchoro unalingana na swali na jibu limehakikiwa kwa usahihi.",
        }
      : {
          method: "Concrete models, diagrams and mathematical symbols",
          tools: "Solution checklist and individual problem",
          kit: "Counters, number cards and squared paper",
          investigate:
            "Model the problem with objects or a diagram and connect each part to a mathematical symbol.",
          apply: "Change one quantity in a school problem. Ask which step must change and why.",
          create:
            "Draw a model, solve the revised problem and verify the result using a second representation.",
          criterion:
            "The model fits the new quantities and a second representation confirms the result.",
        };
  if (early)
    return sw
      ? {
          method: "Onesho, kuiga na mazoezi ya jozi",
          tools: "Uchunguzi na orodha hakiki ya stadi",
          kit: "Picha, kadi na vitu halisi",
          investigate:
            "Onesha mfano polepole. Mpe kila mtoto nafasi ya kujaribu na kupata mrejesho.",
          apply: "Badili picha au kitu. Mwombe mtoto aoneshe mwenzake jinsi ya kufanya kazi hiyo.",
          create: "Chagua kitu kipya na uoneshe mwenzako ulivyojifunza. Badilishaneni nafasi.",
          criterion: "Mtoto anaonesha stadi hiyo kwa mfano mpya bila kuiga jibu la mwalimu.",
        }
      : {
          method: "Modelling, imitation and paired practice",
          tools: "Skills checklist and demonstration",
          kit: "Picture cards, familiar objects and pencils",
          investigate:
            "Model the skill slowly. Let each child practise and give feedback on one attempt.",
          apply:
            "Introduce a new picture or object. Ask each child to show a partner how to use the skill.",
          create: "Choose a new object, show your partner what to do and swap roles.",
          criterion:
            "The child uses the skill correctly with the new example without copying the teacher.",
        };
  if (/accountancy|book-keeping|business|commerce|economics/i.test(subject))
    return {
      method: "Business case study and paired analysis",
      tools: "Case checklist and individual decision slip",
      kit: "A business case, sample records and a comparison chart",
      investigate:
        "Give pairs records from a small business. Ask which entry or fact supports their answer.",
      apply: "Change one condition for a local trader. Ask each group to advise the owner.",
      create:
        "Draft a recommendation. Quote a fact from the revised case and explain its effect on the business.",
      criterion:
        "The recommendation addresses the changed condition and is supported by a specific record.",
    };
  if (/physics|biology|chemistry|science|sayansi/i.test(subject) && !/computer/i.test(subject))
    return sw
      ? {
          method: "Uchunguzi, utabiri na majadiliano",
          tools: "Jedwali la uchunguzi na swali la mwisho",
          kit: "Picha, vielelezo na jedwali la uchunguzi",
          investigate: "Wape jozi kielelezo. Waombe watofautishe walichokiona na walichokitabiri.",
          apply:
            "Badili sharti moja katika mfano wa mazingira ya shule. Wanafunzi watabiri matokeo.",
          create: "Chora au andika utabiri na ulinganishe na ushahidi wa uchunguzi.",
          criterion: "Utabiri umehusishwa na sharti lililobadilika na ushahidi mmoja.",
        }
      : {
          method: "Prediction, observation and guided inquiry",
          tools: "Observation table and individual explanation",
          kit: "A diagram, teacher demonstration and observation sheet",
          investigate:
            "Ask pairs to examine a model or demonstration and compare observations with their predictions.",
          apply:
            "Vary one condition in a familiar situation. Ask groups to predict what would change.",
          create:
            "Draw or tabulate the expected change. Explain your prediction using an observation.",
          criterion:
            "The prediction identifies the changed condition and is supported by an observation.",
        };
  if (/language|communication|literature|kiswahili|fasihi|reading|writing|speaking/i.test(subject))
    return sw
      ? {
          method: "Uchambuzi wa matini na mazoezi ya jozi",
          tools: "Orodha hakiki ya lugha na tathmini rika",
          kit: "Matini fupi, picha na kadi za maneno",
          investigate:
            "Soma au sikiliza matini fupi pamoja na wanafunzi. Waelekeze kutafuta mfano unaoonesha stadi husika.",
          apply:
            "Wape wanafunzi hadhira mpya. Waombe waandae ujumbe kwa wanafunzi wa darasa jingine.",
          create: "Andaa ujumbe mfupi, uwasilishe kwa mwenzako na ueleze uchaguzi wa maneno.",
          criterion: "Ujumbe una maana iliyokusudiwa na lugha inafaa hadhira mpya.",
        }
      : {
          method: "Guided reading, paired practice and peer review",
          tools: "Language checklist and individual response",
          kit: "Short written or recorded text and word cards",
          investigate:
            "Share a short text or recording. Ask pairs to locate an example and explain what it communicates.",
          apply: "Change the audience. Ask pairs to adapt the message for another class.",
          create:
            "Prepare a short written or spoken version. Present it and explain one language choice.",
          criterion: "The adapted response keeps the intended meaning and suits the new audience.",
        };
  if (
    /sport|michezo|art|textile|music|computer|food|agriculture|nutrition|vocational|sanaa/i.test(
      subject,
    )
  )
    return sw
      ? {
          method: "Onesho na mazoezi ya vitendo",
          tools: "Orodha hakiki ya utendaji na tathmini rika",
          kit: "Mfano wa kazi na vifaa vinavyopatikana shuleni",
          investigate: "Onesha hatua muhimu. Elekeza jozi zifanye kwa zamu na kutoa mrejesho.",
          apply: "Omba kikundi kioneshe njia ya kutumia stadi hiyo katika shughuli ya shule.",
          create: "Andaa onesho fupi, lifanyie mazoezi kisha liboreshe kwa ushauri wa mwenzako.",
          criterion:
            "Onesho linafuata hatua muhimu na linaonesha badiliko linalofaa mazingira ya shule.",
        }
      : {
          method: "Demonstration, guided practice and peer critique",
          tools: "Performance checklist and peer review",
          kit: "A worked model and a performance checklist",
          investigate:
            "Demonstrate one feature. Have pairs take turns practising and observing it against a checklist.",
          apply: "Set a practical challenge for a school event using materials available locally.",
          create:
            "Adapt the model, show your work and explain one improvement suggested by a partner.",
          criterion:
            "The demonstration meets the stated need and includes a justified improvement.",
        };
  return sw
    ? {
        method: "Uchunguzi wa vyanzo na majadiliano ya vikundi",
        tools: "Maswali ya mdomo na orodha hakiki ya ushahidi",
        kit: "Picha, ramani au matini fupi",
        investigate:
          "Wape wanafunzi vyanzo viwili vya habari. Uliza ni ushahidi gani unaounga mkono jibu lao.",
        apply:
          "Toa mfano kutoka katika mazingira ya kijiji au mtaa. Omba pendekezo linalotumia ushahidi.",
        create: "Andaa mchoro au maelezo mafupi na utetee pendekezo kwa hoja moja.",
        criterion: "Pendekezo linahusu mazingira yaliyotajwa na linaungwa mkono na ushahidi.",
      }
    : {
        method: "Source inquiry, group discussion and presentation",
        tools: "Oral questions, evidence checklist and exit slip",
        kit: "Two short sources, illustrations or maps",
        investigate:
          "Give pairs two sources. Ask what each shows and which details support their explanation.",
        apply:
          "Present a new example from a nearby community. Ask how the evidence would help explain it.",
        create:
          "Prepare a sketch or short account. Present it and justify one conclusion to another group.",
        criterion:
          "The explanation connects a specific detail from the sources to the new situation.",
      };
}

function earlyTask(main: string, index: number, count: number, sw: boolean, subject: string): Task {
  if (/^Kubaini sauti za irabu/i.test(main)) {
    const vowels = ["a", "e", "i", "o", "u"];
    const start = Math.floor((index * vowels.length) / count);
    const sounds = vowels
      .slice(start, Math.max(start + 1, Math.floor(((index + 1) * vowels.length) / count)))
      .join(", ");
    return {
      topic: "sauti za irabu",
      activity: "Kubaini irabu " + sounds + " katika maneno mawili.",
      evidence: "Mtoto anatambua irabu husika kwa usahihi katika maneno mawili.",
    };
  }
  if (/joined-up hand writing|mwandiko wa chapa/i.test(main)) {
    const letters = [
      "a, c, d",
      "e, i, u",
      "m, n, h",
      "o, g, q",
      "t, l, f",
      "b, p, r",
      "v, w, y",
      "s, x, z",
      "j, k",
    ];
    const group = letters[index % letters.length]!;
    const practice = Math.floor(index / letters.length);
    const unit = sw
      ? ["herufi", "silabi zenye herufi", "maneno yenye herufi", "sentensi fupi zenye herufi"]
      : [
          "letters",
          "syllables with the letters",
          "words with the letters",
          "short sentences with the letters",
        ];
    const example =
      unit[Math.min(3, practice)] +
      " " +
      group +
      (practice > 3 ? (sw ? " katika ujumbe mfupi" : " in a short note") : "");
    return sw
      ? {
          topic: example,
          activity: "Kuandika " + example + " kwa mwandiko wa chapa wenye kikonyo.",
          evidence: "Herufi zina vikonyo na nafasi zilizo sahihi.",
        }
      : {
          topic: example,
          activity: "Write " + example + " using joined-up handwriting.",
          evidence: "Letter shapes are legible and the joins and spaces are consistent.",
        };
  }
  if (/pronounce letter sounds a-z/i.test(main)) {
    const letters = "abcdefghijklmnopqrstuvwxyz";
    const start = Math.floor((index * 26) / count);
    const sounds = letters
      .slice(start, Math.max(start + 1, Math.floor(((index + 1) * 26) / count)))
      .split("")
      .join(", ");
    return {
      topic: "letter sounds",
      activity: "Pronounce the sounds of " + sounds + " and give a word for each sound.",
      evidence: "Each target sound is pronounced correctly and matched to a familiar word.",
    };
  }
  const base = cleanTopic(main).replace(/\s*\([^()]{65,}\)$/, "");
  const prompts = sw
    ? [
        "kwa kuiga mfano wa mwalimu",
        "kwa kutumia picha",
        "kwa kutumia vitu halisi",
        "kwa zamu na mwenzako",
        "kwa kutumia mfano mpya",
        "bila msaada wa mwalimu",
      ]
    : [
        "by following a model",
        "using a picture",
        "using familiar objects",
        "in turns with a partner",
        "using a new example",
        "without help",
      ];
  const settings = sw
    ? [
        "",
        " katika kazi ya jozi",
        " katika zoezi la darasa",
        " kwa mfano wa nyumbani",
        " kwa mfano wa michezo",
        " katika kazi ya kila siku",
        " kwa mfano wa sokoni",
        " katika kazi binafsi",
      ]
    : [
        "",
        " during paired practice",
        " in a class exercise",
        " with an example from home",
        " during a game",
        " in a daily routine",
        " with a market example",
        " in independent work",
      ];
  const numeracy = /arithmetic|kuhesabu/i.test(subject);
  const materials = sw
    ? [
        "vijiti",
        "mbegu",
        "kadi za namba",
        "vifuniko vya chupa",
        "picha",
        "michoro ya wanafunzi",
        "abakasi",
        "vifutio",
        "penseli",
        "noti za mfano",
      ]
    : [
        "sticks",
        "seeds",
        "number cards",
        "bottle tops",
        "pictures",
        "pupil drawings",
        "an abacus",
        "erasers",
        "pencils",
        "model banknotes",
      ];
  const steps = sw
    ? [
        "kwa kuiga mfano",
        "kwa kushirikiana na mwenzako",
        "kwa kujitegemea",
        "na kuhakiki jibu",
        "na kueleza hatua zako",
      ]
    : [
        "following a model",
        "with a partner",
        "on your own",
        "and check the answer",
        "and explain the steps",
      ];
  const cycle = Math.floor(index / prompts.length);
  const variation = numeracy
    ? (sw ? "kwa kutumia " : "using ") +
      materials[index % materials.length] +
      " " +
      steps[Math.min(4, Math.floor(index / materials.length))]
    : prompts[index % prompts.length]! + (settings[cycle % settings.length] || "");
  return {
    topic: base,
    activity: base + " " + variation + ".",
    evidence: sw
      ? "Mtoto anaonesha stadi husika kwa usahihi katika mifano miwili."
      : "The child demonstrates the target skill correctly in two examples.",
  };
}

export function teachingPlan(
  it: Source,
  subject: string,
  sw: boolean,
  index: number,
  count: number,
  early = false,
  baseline = false,
): TeachingPlan {
  const main = cleanTopic(it.main_activity);
  if (baseline) {
    const original = cleanTopic(it.specific_activities[0] || main);
    const extra = sw
      ? [
          "Kujaribu tena kwa mfano mpya",
          "Kueleza hatua na kusahihisha kosa moja",
          "Kujitathmini kwa kutumia mfano mwingine",
          "Kulinganisha kazi ya awali na ya sasa",
        ]
      : [
          "Try the same skill with a fresh example",
          "Explain the steps and correct one error",
          "Check a new attempt against a model",
          "Compare your first and latest attempts",
        ];
    return orientationPlan(
      index === 0 ? original : extra[(index - 1) % extra.length]!,
      subject,
      sw,
      it.resources,
    );
  }
  if (!sw && /safety in sports/i.test(main) && index === count - 1) return sportSafety();
  if (!sw && index === 0 && /conceptual framework of accounting/i.test(main))
    return accountingCase(false);
  if (
    !sw &&
    index === 0 &&
    /dissolution and amalgamation of partnerships/i.test(main) &&
    /^describe/i.test(main)
  )
    return accountingCase(true);
  if (!sw && index === 0 && /construct sentences.*subject.verb agreement/i.test(main))
    return sentenceCase();

  if (sw && index === 0 && /namba za kirumi/i.test(main)) return romanNumerals();
  const profile = approach(subject, sw, early);
  const supplied = it.specific_activities[0];
  let task = early
    ? earlyTask(main, index, count, sw, subject)
    : learningTask(main, index, count, sw, it.assessment || "");
  if (supplied) {
    const choice = it.specific_activities[index % it.specific_activities.length]!;
    const steps = Math.ceil(count / it.specific_activities.length);
    task =
      steps === 1
        ? { ...task, activity: cleanTopic(choice) + "." }
        : learningTask(choice, Math.floor(index / it.specific_activities.length), steps, sw);
  }
  const { activity, topic, evidence } = task;
  const resources = it.resources.trim() || profile.kit;
  const firstResource = resources.split(/[,;|\n]/)[0]?.trim() || "";
  const example =
    firstResource.length <= 66 && firstResource.length > 2
      ? firstResource
      : sw
        ? "kielelezo cha somo"
        : "a classroom example";
  const methods = [
    ...new Set(
      [...String(it.methods || "").matchAll(/(?:^|[.!?]\s+)([^:.!?]{2,52}):/g)].map((m) =>
        m[1]!.trim(),
      ),
    ),
  ]
    .filter(
      (method) =>
        /^\p{L}[\p{L} ()‘’&/-]{1,41}$/u.test(method) &&
        method.split(" ").length <= 5 &&
        !/^(then |ask |guide |use |have |let |toa |uliza |eleza |waongoze )/i.test(method) &&
        !profile.method.toLowerCase().includes(method.toLowerCase()),
    )
    .slice(0, 2);
  const lessonMethods = methods.length
    ? methods.join(", ") + ". " + profile.method
    : profile.method;
  const prior = sw
    ? [
        [
          "Onesha mfano ukitumia " + example + ". Uliza wanachojua kuhusu “" + topic + "”.",
          "Eleza unachotambua na uliza swali moja.",
          "Mwanafunzi anataja jambo linalohusiana na mfano na kuuliza swali.",
        ],
        [
          "Toa mfano kuhusu “" + topic + "”. Wanafunzi watabiri matokeo kabla ya majadiliano.",
          "Toa utabiri na ueleze sababu moja kwa mwenzako.",
          "Utabiri unahusiana na mfano na una sababu moja.",
        ],
        [
          "Omba wanafunzi wakumbuke walichojifunza kuhusu “" +
            topic +
            "”. Uliza sehemu inayowatatiza.",
          "Taja mfano mmoja na jambo linalohitaji ufafanuzi.",
          "Mfano uliotolewa unaonesha uelewa wa awali na hitaji la kujifunza.",
        ],
      ]
    : [
        [
          "Show an example using " +
            example +
            ". Ask what learners already know about “" +
            topic +
            "”.",
          "Describe what you notice and pose one question.",
          "The learner names a relevant feature and asks a question about it.",
        ],
        [
          "Give an example related to “" + topic + "”. Ask for a prediction before discussing it.",
          "Make a prediction and explain your reason to a partner.",
          "The learner gives a prediction supported by one relevant observation.",
        ],
        [
          "Ask pairs to recall a familiar example related to “" +
            topic +
            "”. Invite a point of uncertainty.",
          "Give one example and identify a detail you need to check.",
          "The example reveals prior understanding and a specific question for investigation.",
        ],
      ];
  const intro = prior[index % prior.length]!;
  const review = sw
    ? [
        [
          "Toa kazi binafsi na mrejesho kuhusu hatua iliyowatatiza wanafunzi.",
          "Fanya kazi kwa mfano mwingine. Jihakiki na uoneshe sehemu uliyoboresha.",
          "Kazi binafsi inatimiza kigezo cha somo na inaonesha marekebisho sahihi.",
        ],
        [
          "Waombe wanafunzi wabadilishane kazi na kutoa pendekezo moja la kuboresha.",
          "Hakiki kazi ya mwenzako, kisha rekebisha jibu lako na ueleze sababu.",
          "Pendekezo linahusu kigezo cha kazi na marekebisho yametolewa kwa sababu sahihi.",
        ],
      ]
    : [
        [
          "Set an individual exit task using a fresh example. Give feedback on one missed step.",
          "Try it alone. Check your answer against the criterion and mark one improvement.",
          "The learner explains a correction or verifies the answer against the agreed criterion.",
        ],
        [
          "Ask partners to exchange responses and give one specific suggestion. Check the revisions.",
          "Check a partner’s work, then revise your own response and explain the change.",
          "The feedback identifies a relevant feature and the learner justifies the revision.",
        ],
      ];
  const exit = review[index % 2]!;
  return {
    activity,
    resources,
    methods: lessonMethods,
    tools: profile.tools,
    steps: {
      Introduction: step(intro[0]!, intro[1]!, intro[2]!),
      "Competence development": step(
        (sw
          ? "Rekebisha dhana potofu iliyojitokeza. "
          : "Address a misconception from the opening responses. ") + profile.investigate,
        activity +
          (sw
            ? " Linganisha kazi yako na ya mwenzako na ueleze sababu."
            : " Compare your work with a partner and explain your reasoning."),
        evidence,
      ),
      Design: step(profile.apply, profile.create, profile.criterion),
      Realization: step(exit[0]!, exit[1]!, exit[2]!),
    },
  };
}

export const stageText = (it: Source, language = "en") =>
  teachingPlan(it, "", language === "sw", 0, 1).steps;
