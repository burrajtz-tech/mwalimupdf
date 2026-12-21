import type { ActivitySummary } from "@/lib/activity-order";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { ArrowUp, ArrowDown } from "lucide-react";

export function ActivityOrder({
  topics,
  custom,
  picked,
  onChange,
  sw,
}: {
  topics: ActivitySummary[];
  custom: boolean;
  picked: string[];
  onChange: (next: string[]) => void;
  sw: boolean;
}) {
  const byId = new Map(topics.map((t) => [t.id, t]));
  const selected = picked.flatMap((id) => byId.get(id) ?? []);
  const move = (i: number, d: number) => {
    const next = picked.slice();
    const [id] = next.splice(i, 1);
    if (!id) return;
    next.splice(i + d, 0, id);
    onChange(next);
  };
  const count = (n: number) => (sw ? "Vipindi " + n : n + (n === 1 ? " period" : " periods"));
  return (
    <div className="mt-4 space-y-4">
      {custom && (
        <>
          <p className="text-sm text-muted-foreground">
            {sw
              ? "Chagua shughuli kwa mpangilio wa kufundisha. Zilizobaki zitafuata kwa mpangilio wa muhtasari."
              : "Select learning activities in teaching order. Unselected activities follow in syllabus order."}
          </p>
          {selected.length > 0 && (
            <section className="rounded-xl border bg-muted/40 p-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">
                  {sw ? "Mpangilio wako" : "Your teaching order"} ({selected.length})
                </h3>
                <Button type="button" variant="ghost" onClick={() => onChange([])}>
                  {sw ? "Futa chaguo" : "Clear selection"}
                </Button>
              </div>
              <ol aria-live="polite" className="divide-y">
                {selected.map((topic, i) => (
                  <li key={topic.id} className="flex items-center gap-1 py-2 text-sm">
                    <span className="self-start font-semibold">{i + 1}.</span>
                    <div className="min-w-0 flex-1 break-words">
                      {topic.main_activity}
                      <p className="text-xs text-muted-foreground">
                        {topic.specific_competence} · {count(topic.periods)}
                      </p>
                    </div>
                    {[-1, 1].map((d) => (
                      <Button
                        key={d}
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="shrink-0"
                        disabled={i + d < 0 || i + d >= selected.length}
                        aria-label={
                          (d < 0
                            ? sw
                              ? "Pandisha "
                              : "Move up "
                            : sw
                              ? "Shusha "
                              : "Move down ") + topic.main_activity
                        }
                        onClick={() => move(i, d)}
                      >
                        {d < 0 ? <ArrowUp /> : <ArrowDown />}
                      </Button>
                    ))}
                  </li>
                ))}
              </ol>
            </section>
          )}
        </>
      )}
      <ol className="space-y-2">
        {topics.map((topic, i) => {
          const prev = topics[i - 1];
          const pos = picked.indexOf(topic.id);
          return (
            <li key={topic.id}>
              {(!prev ||
                prev.specific_competence !== topic.specific_competence ||
                prev.main_competence !== topic.main_competence) && (
                <h3 className="mb-2 mt-5 text-sm font-semibold text-primary">
                  <span className="block text-xs font-medium text-muted-foreground">
                    {sw ? "Umahiri mahususi" : "Specific competence"}
                  </span>
                  {topic.specific_competence || topic.main_competence}
                </h3>
              )}
              <div className="rounded-xl border p-3" data-activity={topic.id}>
                <div className="flex items-start gap-3">
                  {custom ? (
                    <div className="relative shrink-0">
                      <Checkbox
                        id={"activity-" + topic.id}
                        aria-label={(sw ? "Chagua " : "Choose ") + topic.main_activity}
                        checked={pos >= 0}
                        onCheckedChange={() =>
                          onChange(
                            pos < 0
                              ? [...picked, topic.id]
                              : picked.filter((id) => id !== topic.id),
                          )
                        }
                        className="size-7 [&_svg]:hidden"
                      />
                      {pos >= 0 && (
                        <span
                          aria-hidden
                          className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs font-bold text-primary-foreground"
                        >
                          {pos + 1}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-sm text-muted-foreground">{i + 1}.</span>
                  )}
                  <div className="min-w-0 flex-1 break-words">
                    <label
                      htmlFor={custom ? "activity-" + topic.id : undefined}
                      className={"block text-sm font-medium " + (custom ? "cursor-pointer" : "")}
                    >
                      {topic.main_activity}
                    </label>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {count(topic.periods)}
                      {topic.periodLabel && (sw ? " · Shughuli ya kipindi" : " · Period activity")}
                    </p>
                    {topic.shared && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {sw
                          ? "Chanzo kimetenga vipindi hivi kwa pamoja. Sehemu hizi zinahamishwa pamoja."
                          : "These parts share one period allocation and move together."}
                      </p>
                    )}
                    {topic.details.length > 0 && (
                      <details className="mt-2 text-sm">
                        <summary className="cursor-pointer py-1 text-primary">
                          {sw ? "Shughuli mahususi" : "Specific learning activities"} (
                          {topic.details.length})
                        </summary>
                        <ul className="list-disc space-y-1 pl-4 text-muted-foreground">
                          {topic.details.map((text) => (
                            <li key={text}>{text}</li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
