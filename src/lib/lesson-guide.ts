import { step, type Sequence } from "./iddr.ts";

function outcome(value: string) {
  return value
    .trim()
    .replace(/\byour\b/gi, "their")
    .replace(/\byourself\b/gi, "themselves")
    .replace(/\bmaneno yako\b/g, "maneno yao")
    .replace(/\bulichojifunza\b/g, "walichojifunza")
    .replace(/^(?:P\d+\s*[:.]|\([a-z]\)|\d+[.)])\s*/i, "")
    .replace(
      /^(?:(?:the )?(?:students?|learners?|pupils?) (?:should |will |can |were )?(?:be )?(?:able )?)?(?:to )?/i,
      "",
    )
    .replace(/[.;\s]+$/, "")
    .replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase());
}

export function lessonRemarks(activities: string[], sw: boolean, fallback: string) {
  const tasks = [
    ...new Set(
      activities
        .flatMap((a) => a.split(/\n+/))
        .map(outcome)
        .filter(Boolean),
    ),
  ];
  if (!tasks.length) tasks.push(outcome(fallback));
  const last = tasks.pop()!;
  const text = tasks.length ? tasks.join(", ") + (sw ? " na " : " and ") + last : last;
  return sw
    ? "Wanafunzi _____ kati ya _____ waliweza " +
        text +
        ". Hatua za marekebisho zilizofuata zililenga kuboresha uwezo wa wanafunzi."
    : "_____ out of _____ students were able to " +
        text +
        ". Subsequent remedial measures included to improve the students’ abilities.";
}

type Profile = { investigate: string; apply: string; create: string; criterion: string };
export function guidedStages(
  activity: string,
  topic: string,
  evidence: string,
  resource: string,
  profile: Profile,
  sw: boolean,
  number: number,
  previous: string,
): Sequence {
  const task = activity
    .split("\n")
    .map(outcome)
    .join(sw ? " na " : " and ");
  const focus = topic.replace(/[.\s]+$/, "").replace(/^“|”$/g, "");
  const previousTask = previous.trim().replace(/[.\s]+$/, "");
  const recall = previous
    ? sw
      ? "Kumbushana kuhusu kazi ya awali “" + previousTask + "”. "
      : "Recall one example from the previous task “" + previousTask + "”. "
    : "";
  const practical =
    /^(?:make|construct|demonstrate|draw|perform|calculate|solve|prepare|write|play|build|design|measure)\b/i.test(
      task,
    );
  let question = sw
    ? "Unajua nini kuhusu “" + focus + "”? Toa mfano."
    : practical
      ? "What would you need first to " + task + "?"
      : "Where have you encountered “" + focus + "”? Give one example.";
  if (!sw && /meaning of mathematics/i.test(focus)) {
    question = "Where do you count, measure or compare things each day?";
    profile = {
      investigate:
        "Help pairs sort everyday tasks into counting, measuring and comparing. Ask what the tasks have in common.",
      apply: "Ask groups to find three ways a market seller uses mathematics.",
      create: "Show how a seller measures goods, calculates a price and checks change.",
      criterion: "Each of three market tasks is linked to the correct mathematical operation.",
    };
  } else if (!sw && /branches of mathematics/i.test(focus)) {
    question = "How does measuring a plot differ from calculating the cost of fencing it?";
    profile = {
      investigate:
        "Give pairs examples of shapes, fractions, equations and data to sort by branch.",
      apply:
        "Ask groups to match a builder’s, trader’s and researcher’s tasks to mathematical branches.",
      create: "Classify the three tasks and justify each match with one example.",
      criterion: "Each occupation is linked to a relevant branch with a valid reason.",
    };
  } else if (!sw && /midpoint/i.test(focus)) {
    question = "How could you find a point halfway between two marked locations?";
    profile = {
      investigate:
        "Mark two points on a coordinate grid. Guide pairs to average each pair of coordinates.",
      apply: "Ask pairs to locate a meeting point halfway between two schools on a grid map.",
      create: "Plot the schools, calculate the meeting point and verify both distances.",
      criterion: "The midpoint has the correct coordinates and lies equally far from both schools.",
    };
  }
  const method = sw
    ? ["Maswali ya mdomo", "Majadiliano ya jozi", "Swali fupi la maandishi"][number % 3]!
    : ["Oral questions", "Think-pair-share", "Short written question"][number % 3]!;
  const check = sw
    ? ["zoezi fupi", "swali la mwisho", "jaribio fupi"][number % 3]!
    : ["exercise", "exit ticket", "mini-quiz"][number % 3]!;
  if (sw)
    return {
      Introduction: step(
        (previous ? "Waombe wanafunzi wakumbuke kazi ya awali “" + previousTask + "”. " : "") +
          "Uliza swali. " +
          question,
        recall + "Toa jibu na ujadili mfano wako na mwenzako.",
        method + " na orodha hakiki. Mwanafunzi anatoa mfano unaohusiana na mada.",
      ),
      "Competence development": step(
        "Tumia " +
          resource +
          " kuongoza wanafunzi katika kazi ya " +
          task +
          ". " +
          profile.investigate +
          " Fafanua sehemu zenye utata.",
        activity + " Eleza hatua ulizofuata na sahihisha kosa kwa msaada wa mwenzako.",
        "Orodha hakiki na maswali ya uchunguzi. " + evidence,
      ),
      Design: step(
        "Waongoze wanafunzi kutumia walichojifunza kuhusu “" + focus + "”. " + profile.apply,
        profile.create + " Linganisha matokeo na utetee uamuzi wako.",
        "Vigezo vya kazi ya matumizi. " + profile.criterion,
      ),
      Realization: step(
        "Toa " +
          check +
          " la mtu binafsi kuhusu “" +
          focus +
          "”. Toa mrejesho kwa kutumia mwongozo wa majibu.",
        activity + " Hakiki jibu lako na rekebisha makosa.",
        "Mwongozo wa majibu na tathmini binafsi. Hakiki uwezo wa " + task + " bila msaada.",
      ),
    };
  return {
    Introduction: step(
      (previous
        ? "Ask learners for an example from the previous task “" + previousTask + "”. "
        : "") +
        "Ask the class, ‘" +
        question +
        "’",
      recall +
        (number % 3 === 2 ? "Write a short response" : "Share an initial response") +
        " and explain your example to a partner.",
      method +
        " and observation checklist. The response connects a relevant example to “" +
        focus +
        "”.",
    ),
    "Competence development": step(
      "Use " +
        resource +
        " to guide learners to " +
        task +
        ". " +
        profile.investigate +
        " Check each attempt and clarify difficulties.",
      activity + " Share findings with a partner, explain your reasoning and correct errors.",
      "Observation checklist and discussion questions. " + evidence,
    ),
    Design: step(
      "Ask learners to apply what they know about “" +
        focus +
        "”. " +
        profile.apply +
        " Ask them to justify their approach.",
      profile.create + " Compare your result with a peer and explain your choice.",
      "Application rubric and presentation checklist. " + profile.criterion,
    ),
    Realization: step(
      "Set a short individual " +
        check +
        " requiring learners to " +
        task +
        ". Share the marking guide and give corrective feedback.",
      "Complete the " +
        check +
        " independently. Check your work against the guide and explain one correction.",
      "Marking guide and self-assessment checklist. The learner can " + task + " independently.",
    ),
  };
}
