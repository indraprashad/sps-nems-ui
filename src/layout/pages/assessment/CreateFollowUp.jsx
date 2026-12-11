import { useState, useEffect, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { AlertTriangle } from 'lucide-react';
import { assessmentAction } from '../../../services/assessmentServices';
import StepIndicator from './components/StepIndicator';
import FollowUpHeader from './components/FollowUpHeader';
import FollowUpStepContent from './components/FollowUpStepContent';
import FollowUpNavBar from './components/FollowUpNavBar';
import useAssessmentChecklist from './components/useAssessmentChecklist';
import useFollowUpForm from './components/useFollowUpForm';
import useFollowUpSubmit from './components/useFollowUpSubmit';
import AssessmentConfirmDialogs from './components/AssessmentConfirmDialogs';
import { WRITE_ROLES } from '../users/userConstants';
import { NC_STATUS_ACTIVE } from '../non-compliance/nonComplianceConstants';
import { useRequireRole } from '../../../hooks/useRequireRole';
import { useSyncPause } from '../../../hooks/useSyncPause';

const CreateFollowUp = () => {
  useRequireRole({ allow: WRITE_ROLES });
  const { assessment_id } = useParams();
  const navigate = useNavigate();
  useSyncPause();

  const [parent, setParent] = useState(null);
  const [parentLoading, setParentLoading] = useState(true);
  const [step, setStep] = useState(0);
  const [responses, setResponses] = useState({});
  const [overallObservation, setOverallObservation] = useState('');
  const [photos, setPhotos] = useState({});
  const [showIncompleteConfirm, setShowIncompleteConfirm] = useState(false);

  const { domains, loadingChecklist, checklistError, scoreOptions, loadChecklist } = useAssessmentChecklist(parent);
  const { form, setForm, gpsLoading, captureGps, pendingGps, confirmGpsUpdate, cancelGpsUpdate } = useFollowUpForm(parent);
  const { saving, handleSubmit } = useFollowUpSubmit(assessment_id, form, responses, navigate, overallObservation, photos);

  const existingEvidence = useMemo(() => {
    const map = {};
    (parent?.responses ?? []).forEach(r => {
      if (r.evidence?.length) map[r.checklist_item_id] = r.evidence;
    });
    return map;
  }, [parent]);

  useEffect(() => {
    assessmentAction('GET', assessment_id, null, null)
      .then(res => setParent(res.data))
      .catch(() => { })
      .finally(() => setParentLoading(false));
  }, [assessment_id]);

  useEffect(() => {
    const itemsWithPrevious = domains.flatMap(d => d.items).filter(item => item.previousScore !== undefined);
    if (itemsWithPrevious.length === 0) return;
    setResponses(prev => {
      const seeded = { ...prev };
      itemsWithPrevious.forEach(item => {
        if (seeded[item.item_id]) return;
        seeded[item.item_id] = { score: item.previousScore, observation: item.previousObservation };
      });
      return seeded;
    });
  }, [domains]);

  const handleNext = async () => { setStep(1); await loadChecklist(); };

  const activeNcCount = (parent?.non_compliances ?? []).filter(nc => nc.status === NC_STATUS_ACTIVE).length;
  const totalItems = domains.reduce((sum, d) => sum + d.items.length, 0);
  const answeredItems = Object.values(responses).filter(r => r?.is_na ? !!r?.observation?.trim() : (r?.score !== undefined && r?.score !== '')).length;
  const isChecklistComplete = totalItems > 0 && answeredItems === totalItems;

  const attemptSubmit = () => {
    if (totalItems > 0 && !isChecklistComplete) { setShowIncompleteConfirm(true); return; }
    handleSubmit();
  };

  const confirmIncompleteSubmit = () => { setShowIncompleteConfirm(false); handleSubmit(); };

  return (
    <div className="flex-1 min-h-full bg-sage p-4 lg:p-8 overflow-auto font-sans">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-[1400px] mx-auto space-y-4">

        <FollowUpHeader parentLoading={parentLoading} parent={parent} assessmentId={assessment_id} />

        {!parentLoading && activeNcCount > 0 && (
          <div className="bg-red-50 border border-red-100 rounded-xl px-5 py-3 flex items-center gap-3">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            <p className="text-sm text-red-700">
              <span className="font-semibold">{activeNcCount} active non-compliance{activeNcCount !== 1 ? 's' : ''}</span>
              {' '}from the original assessment must be re-assessed. Previous scores are pre-filled — update them to reflect the current state.
            </p>
          </div>
        )}

        <StepIndicator step={step} />

        <FollowUpStepContent
          step={step}
          form={form}
          onChange={setForm}
          gpsLoading={gpsLoading}
          onCaptureGps={captureGps}
          checklistError={checklistError}
          domains={domains}
          responses={responses}
          onResponseChange={setResponses}
          loadingChecklist={loadingChecklist}
          scoreOptions={scoreOptions}
          onRetry={loadChecklist}
          overallObservation={overallObservation}
          onOverallObservationChange={setOverallObservation}
          photos={photos}
          onPhotosChange={setPhotos}
          existingEvidence={existingEvidence}
        />

        <FollowUpNavBar
          step={step}
          saving={saving}
          isNextDisabled={!form.assessed_at}
          isChecklistComplete={isChecklistComplete}
          answeredItems={answeredItems}
          totalItems={totalItems}
          onCancelOrBack={step === 0 ? () => navigate(`/assessments/${assessment_id}`) : () => setStep(0)}
          onNext={handleNext}
          onSubmit={attemptSubmit}
        />

        <AssessmentConfirmDialogs
          showIncompleteConfirm={showIncompleteConfirm}
          answeredItems={answeredItems}
          totalItems={totalItems}
          saving={saving}
          onConfirmIncomplete={confirmIncompleteSubmit}
          onCancelIncomplete={() => setShowIncompleteConfirm(false)}
          pendingGps={pendingGps}
          onConfirmGps={confirmGpsUpdate}
          onCancelGps={cancelGpsUpdate}
        />

      </motion.div>
    </div>
  );
};

export default CreateFollowUp;
