import { Btn } from './ui';

const FollowUpNavBar = ({
  step, saving, isNextDisabled, isChecklistComplete,
  answeredItems, totalItems, onCancelOrBack, onNext, onSubmit,
}) => (
  <div className="bg-white rounded-xl px-6 py-4 flex items-center justify-between gap-3">
    <Btn variant="outline" disabled={saving} onClick={onCancelOrBack}>
      {step === 0 ? 'Cancel' : '← Back'}
    </Btn>
    {step === 0 ? (
      <Btn onClick={onNext} disabled={isNextDisabled}>Next →</Btn>
    ) : (
      <Btn loading={saving} onClick={onSubmit}>
        Submit Follow-Up{totalItems > 0 && !isChecklistComplete ? ` (${answeredItems}/${totalItems})` : ''}
      </Btn>
    )}
  </div>
);

export default FollowUpNavBar;
