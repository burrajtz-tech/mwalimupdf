type Grade = { id: string; name: string; level: string };

export function ClassFilter({
  classes,
  value,
  onChange,
}: {
  classes: Grade[] | undefined;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <select
      aria-label="Filter by class"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-10 min-w-0 border border-input bg-background px-3 text-sm"
    >
      <option value="">All classes</option>
      {[...new Set(classes?.map((c) => c.level))].map((level) => (
        <optgroup key={level} label={level}>
          {classes
            ?.filter((c) => c.level === level)
            .map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
        </optgroup>
      ))}
    </select>
  );
}
