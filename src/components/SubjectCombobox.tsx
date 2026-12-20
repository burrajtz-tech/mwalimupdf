import { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { groups, type Group, type SubjectOption } from "@/lib/curriculum";
import { useI18n } from "@/lib/i18n";

export function SubjectCombobox({
  subjects,
  value,
  onChange,
  label = "Subject",
  ready,
}: {
  subjects: SubjectOption[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
  ready: string[] | undefined;
}) {
  const [open, setOpen] = useState(false);
  const { lang } = useI18n();
  const sw = lang === "sw";
  const selected = subjects.find((s) => s.id === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-label={label}
          aria-expanded={open}
          className="h-auto min-h-12 w-full px-4 text-[0.9375rem] text-foreground min-w-0 justify-between text-left whitespace-normal font-normal"
        >
          <span className="min-w-0 break-words">
            {selected?.name ?? (sw ? "Chagua somo" : "Choose subject")}
          </span>
          <ChevronsUpDown className="size-4 shrink-0" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
        <Command>
          <CommandInput placeholder={sw ? "Tafuta somo…" : "Search subject…"} />
          <CommandList className="max-h-[min(320px,calc(var(--radix-popover-content-available-height)-52px))]">
            <CommandEmpty>{sw ? "Hakuna somo lililopatikana" : "No subject found"}</CommandEmpty>
            {(Object.keys(groups) as Group[]).map((group) => {
              const items = subjects.filter((s) => s.group === group);
              if (!items.length) return null;
              return (
                <CommandGroup key={group} heading={groups[group][sw ? 1 : 0]}>
                  {items.map((s) => (
                    <CommandItem
                      key={s.id}
                      value={s.name}
                      keywords={[s.alias ?? "", s.field ?? "", s.code ?? "", ...groups[group]]}
                      aria-label={s.name}
                      onSelect={() => {
                        onChange(s.id);
                        setOpen(false);
                      }}
                    >
                      <Check className={value === s.id ? "size-4" : "size-4 opacity-0"} />
                      <span className="min-w-0 flex-1 break-words">
                        {s.name}
                        {s.field && (
                          <span className="block text-xs text-muted-foreground">{s.field}</span>
                        )}
                        {!sw &&
                          s.alias &&
                          [
                            "Hisabati",
                            "Sayansi",
                            "Jiografia na Mazingira",
                            "Sanaa na Michezo",
                            "Elimu ya Dini",
                            "Maarifa ya Jamii",
                            "Stadi za Kazi",
                            "Uraia na Maadili",
                            "Sayansi na Teknolojia",
                          ].includes(s.name) && (
                            <span className="block text-xs text-muted-foreground">{s.alias}</span>
                          )}
                      </span>
                      {ready?.includes(s.id) && (
                        <span className="bg-secondary px-2 py-0.5 text-xs text-secondary-foreground">
                          {sw ? "Tayari" : "Ready"}
                        </span>
                      )}
                    </CommandItem>
                  ))}
                </CommandGroup>
              );
            })}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
