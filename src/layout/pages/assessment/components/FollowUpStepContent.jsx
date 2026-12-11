import { AnimatePresence, motion } from 'motion/react';
import FollowUpBasicForm from './FollowUpBasicForm';
import ChecklistStep from './ChecklistStep';
import { Btn } from './ui';

const FollowUpStepContent = ({
  step, form, onChange, gpsLoading, onCaptureGps,
  checklistError, domains, responses, onResponseChange,
  loadingChecklist, scoreOptions, onRetry,
  overallObservation, onOverallObservationChange,
  photos, onPhotosChange, existingEvidence,
}) => {
  let stepContent;
  if (step === 0) {
    stepContent = (
      <FollowUpBasicForm
        form={form}
        onChange={onChange}
        gpsLoading={gpsLoading}
        onCaptureGps={onCaptureGps}
      />
    );
  } else if (checklistError) {
    stepContent = (
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <p className="text-sm text-red-500 font-medium">Failed to load checklist.</p>
        <Btn variant="outline" onClick={onRetry}>Retry</Btn>
      </div>
    );
  } else {
    stepContent = (
      <ChecklistStep
        domains={domains}
        responses={responses}
        onChange={onResponseChange}
        loading={loadingChecklist}
        scoreOptions={scoreOptions}
        isFollowUp
        overallObservation={overallObservation}
        onOverallObservationChange={onOverallObservationChange}
        photos={photos}
        onPhotosChange={onPhotosChange}
        existingEvidence={existingEvidence}
      />
    );
  }

  return (
    <div className="bg-white rounded-xl p-6 min-h-[300px]">
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.18 }}
        >
          {stepContent}
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

export default FollowUpStepContent;
