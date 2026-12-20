import { ChevronDown, Plus, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { endTime, validateTimetable, type TeachingSlot } from "@/lib/schedule";
export function LessonOptions({
  attendance = true,
  sw = false,
  slots,
  onChange,
  registered,
  onRegistered,
  periodsPerWeek,
  periodMinutes,
}: {
  attendance?: boolean;
  sw?: boolean;
  slots: TeachingSlot[];
  onChange: (slots: TeachingSlot[]) => void;
  registered: { girls: string; boys: string };
  onRegistered: (value: { girls: string; boys: string }) => void;
  periodsPerWeek: number;
  periodMinutes: number;
}) {
  const [open, setOpen] = useState(false);
  const update = (index: number, next: Partial<TeachingSlot>) =>
    onChange(slots.map((s, i) => (i === index ? { ...s, ...next } : s)));
  const errors = validateTimetable(slots, periodsPerWeek, periodMinutes);
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="sm:col-span-2 border-t pt-3">
      <CollapsibleTrigger asChild>
        <Button variant="ghost" className="w-full justify-between px-0">
          {attendance
            ? sw
              ? "Ratiba na mahudhurio"
              : "Timetable & attendance options"
            : sw
              ? "Ratiba ya vipindi"
              : "Timetable options"}{" "}
          <ChevronDown className={open ? "size-4 rotate-180" : "size-4"} />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-4 pt-3">
        <p className="text-sm text-muted-foreground">
          {periodsPerWeek} {sw ? "vipindi kwa wiki" : "periods per week"} · {periodMinutes}{" "}
          {sw ? "dakika kwa kipindi" : "minutes per period"}
        </p>
        <p className="text-xs text-muted-foreground">
          {sw
            ? "Tarehe za maandalio zitabaki wazi usipojaza ratiba. Tumia ratiba moja kwa nyaraka zote."
            : "Lesson plan dates stay blank unless you enter a timetable. Use the same timetable for all documents."}
        </p>
        <div className="space-y-3">
          {(sw
            ? ["Jumatatu", "Jumanne", "Jumatano", "Alhamisi", "Ijumaa"]
            : ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
          ).map((name, i) => {
            const day = i + 1,
              checked = slots.some((s) => s.day === day);
            return (
              <div key={day} className="border-b pb-3">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <Checkbox
                    aria-label={name}
                    checked={checked}
                    onCheckedChange={(v) =>
                      onChange(
                        v
                          ? [...slots, { day, start: "", periods: 1 }]
                          : slots.filter((s) => s.day !== day),
                      )
                    }
                  />
                  {name}
                </label>
                {checked && (
                  <div className="mt-2 space-y-2 pl-6">
                    {slots.map(
                      (slot, index) =>
                        slot.day === day && (
                          <div
                            key={index}
                            className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]"
                          >
                            <label className="grid gap-1 text-xs">
                              {sw ? "Muda wa kuanza" : "Starting time"}
                              <Input
                                aria-label={`${name} starting time ${index + 1}`}
                                type="time"
                                required
                                value={slot.start}
                                onChange={(e) => update(index, { start: e.target.value })}
                              />
                            </label>
                            <label className="col-start-1 grid gap-1 text-xs sm:col-start-auto">
                              {sw ? "Vipindi" : "Periods"}
                              <select
                                aria-label={`${name} periods ${index + 1}`}
                                className="h-9 rounded-md border bg-background px-2 text-sm"
                                value={slot.periods}
                                onChange={(e) => update(index, { periods: Number(e.target.value) })}
                              >
                                <option value={1}>
                                  {sw ? "Kimoja" : "Single"} · {periodMinutes} min
                                </option>
                                <option value={2}>
                                  {sw ? "Viwili" : "Double"} · {periodMinutes * 2} min
                                </option>
                              </select>
                              <span className="text-muted-foreground">
                                {sw ? "Mwisho" : "Ends"}{" "}
                                {endTime(slot.start, slot.periods * periodMinutes) || "—"}
                              </span>
                            </label>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="col-start-2 row-start-1 mt-4 sm:col-start-auto sm:row-start-auto"
                              aria-label={`Remove ${name} time ${index + 1}`}
                              onClick={() => onChange(slots.filter((_, j) => j !== index))}
                            >
                              <X className="size-4" />
                            </Button>
                          </div>
                        ),
                    )}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onChange([...slots, { day, start: "", periods: 1 }])}
                    >
                      <Plus className="size-4" />
                      {sw ? "Ongeza muda wa kuanza" : "Add starting time"}
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {!!errors.length && (
          <ul className="text-sm text-destructive" role="status">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        )}
        {attendance && (
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1">
              <Label htmlFor="rg">{sw ? "Wasichana waliosajiliwa" : "Registered girls"}</Label>
              <Input
                id="rg"
                type="number"
                min={0}
                max={500}
                value={registered.girls}
                onChange={(e) => onRegistered({ ...registered, girls: e.target.value })}
              />
            </div>
            <div className="grid gap-1">
              <Label htmlFor="rb">{sw ? "Wavulana waliosajiliwa" : "Registered boys"}</Label>
              <Input
                id="rb"
                type="number"
                min={0}
                max={500}
                value={registered.boys}
                onChange={(e) => onRegistered({ ...registered, boys: e.target.value })}
              />
            </div>
          </div>
        )}
      </CollapsibleContent>
    </Collapsible>
  );
}
