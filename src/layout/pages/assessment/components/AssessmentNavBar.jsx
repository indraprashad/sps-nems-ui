import { Btn } from './ui';

const AssessmentNavBar = ({
  step, saving, draft, isNextDisabled, isChecklistComplete,
  answeredItems, totalItems, onCancelOrBack, onNext, onSubmit,
}) => {
  let actionButton;
  if (step === 0) {
    actionButton = <Btn onClick={onNext} disabled={isNextDisabled}>Next →</Btn>;
  } else if (draft) {
    actionButton = (
      <Btn loading={saving} onClick={onSubmit}>
        Submit Assessment{totalItems > 0 && !isChecklistComplete ? ` (${answeredItems}/${totalItems})` : ''}
      </Btn>
    );
  } else {
    actionButton = <Btn loading={saving} onClick={onSubmit}>Save as Draft</Btn>;
  }

  return (
    <div className="bg-white rounded-xl px-6 py-4 flex items-center justify-between gap-3">
      <Btn variant="outline" disabled={saving} onClick={onCancelOrBack}>
        {step === 0 ? 'Cancel' : '← Back'}
      </Btn>
      <div className="flex gap-2">
        {actionButton}
      </div>
    </div>
  );
};

export default AssessmentNavBar;
