import { CheckCircle2, ClipboardList, ListChecks } from 'lucide-react';

const STEPS = [
  { label: 'Basic Info', icon: ClipboardList },
  { label: 'Checklist', icon: ListChecks },
];

const getStepCircleClass = (done, active) => {
  if (done) return 'bg-forest-2 text-white';
  if (active) return 'bg-forest-2/10 text-forest-2 ring-2 ring-forest-2';
  return 'bg-gray-100 text-gray-400';
};

const getStepLabelClass = (active, done) => {
  if (active) return 'text-ink';
  if (done) return 'text-forest-2';
  return 'text-gray-400';
};

const getStepStatusText = (active, done) => {
  if (active) return 'In progress';
  if (done) return 'Complete';
  return 'Pending';
};

const StepIndicator = ({ step }) => (
  <div className="bg-white rounded-xl px-6 py-4">
    <div className="flex items-center">
      {STEPS.map((s, i) => {
        const done = step > i;
        const active = step === i;
        return (
          <div key={s.label} className="flex items-center flex-1 last:flex-none">
            <div className="flex items-center gap-2.5 shrink-0">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all duration-200 ${getStepCircleClass(done, active)}`}>
                {done ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
              </div>
              <div>
                <p className={`text-sm font-semibold leading-tight ${getStepLabelClass(active, done)}`}>
                  {s.label}
                </p>
                <p className="text-xs text-gray-400">{getStepStatusText(active, done)}</p>
              </div>
            </div>
            {i < STEPS.length - 1 && (
              <div className={`flex-1 h-0.5 mx-5 rounded-full transition-all duration-300 ${done ? 'bg-forest-2' : 'bg-gray-200'}`} />
            )}
          </div>
        );
      })}
    </div>
  </div>
);

export default StepIndicator;
