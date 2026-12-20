import { useI18n } from "@/lib/i18n";

type Props = {
  labels: [string, string, string];
  step: number;
  canVisit: (target: number) => boolean;
  onVisit: (target: number) => void;
};

export function WizardProgress({ labels, step, canVisit, onVisit }: Props) {
  const { lang } = useI18n();
  return (
    <ol className="wizard-progress" aria-label={lang === "sw" ? "Hatua" : "Document progress"}>
      {labels.map((label, index) => {
        const target = index + 1;
        return (
          <li key={label} data-reached={target <= step}>
            <button
              type="button"
              aria-current={step === target ? "step" : undefined}
              disabled={!canVisit(target)}
              onClick={() => {
                if (step !== target) onVisit(target);
              }}
            >
              <span aria-hidden>{target < step ? "✓" : target}</span>
              {label}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
