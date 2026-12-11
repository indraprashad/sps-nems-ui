import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft } from 'lucide-react';
import StepIndicator from './components/StepIndicator';
import AssessmentStepContent from './components/AssessmentStepContent';
import AssessmentNavBar from './components/AssessmentNavBar';
import useAssessmentChecklist from './components/useAssessmentChecklist';
import useAssessmentSubmit from './components/useAssessmentSubmit';
import useGpsCapture from './components/useGpsCapture';
import AssessmentConfirmDialogs from './components/AssessmentConfirmDialogs';
import { initForm, initResponses, initExistingEvidence, loadDraftSnapshot } from './assessmentFormInit';
import { setKv, draftLsKey } from '../../../utils/offlineDb';
import { WRITE_ROLES } from '../users/userConstants';
import { useRequireRole } from '../../../hooks/useRequireRole';
import { useSyncPause } from '../../../hooks/useSyncPause';
import { ApiUtils } from '../../../utils/ApiUtils';
import { SNACKBAR_OPEN } from '../../../reducers';
import { deleteEvidence, replaceEvidence } from '../../../services/assessmentServices';

const CreateAssessment = () => {
  useRequireRole({ allow: WRITE_ROLES });
  const navigate = useNavigate();
  const location = useLocation();
  const draft = location.state?.draft ?? null;
  const draftKey = draft ? draftLsKey(draft.id) : null;
  useSyncPause(draft?.id ?? null);
  let forcedToggle = null;
  if (location.state?.non_registered) forcedToggle = 'non_registered';
  else if (location.state?.prefill_farm_id) forcedToggle = 'registered';

  const [step, setStep] = useState(0);
  const [form, setForm] = useState(() => initForm(draft, location));
  const [initialFarm] = useState(() => location.state?.prefill_farm ?? draft?.farm ?? null);
  const [responses, setResponses] = useState(() => initResponses(draft));
  const [overallObservation, setOverallObservation] = useState(() => draft?.overall_observation ?? '');
  const [photos, setPhotos] = useState({});
  const [existingEvidence, setExistingEvidence] = useState(() => initExistingEvidence(draft));
  const [showIncompleteConfirm, setShowIncompleteConfirm] = useState(false);
  const { gpsLoading, captureGps, pendingGps, confirmGpsUpdate, cancelGpsUpdate } = useGpsCapture(setForm);

  const handleDeleteEvidence = async (itemId, evidence) => {
    try {
      await deleteEvidence(evidence.id);
      setExistingEvidence(prev => ({ ...prev, [itemId]: (prev[itemId] ?? []).filter(e => e.id !== evidence.id) }));
    } catch {
      // ApiUtils already showed the error; the photo stays as it was.
    }
  };

  const handleReplaceEvidence = async (itemId, evidence, file) => {
    try {
      const res = await replaceEvidence(evidence.id, file);
      setExistingEvidence(prev => ({ ...prev, [itemId]: (prev[itemId] ?? []).map(e => e.id === evidence.id ? res.data : e) }));
    } catch {
      // ApiUtils already showed the error; the original photo is kept.
    }
  };

  const { domains, loadingChecklist, checklistError, scoreOptions, loadChecklist } = useAssessmentChecklist();
  const { saving, handleSubmit } = useAssessmentSubmit(form, draft, responses, navigate, overallObservation, photos);

  const draftId = draft?.id;
  useEffect(() => { if (draftId) loadChecklist(); }, [draftId, loadChecklist]);

  useEffect(() => {
    if (!draftId) return;
    loadDraftSnapshot(draftId).then(saved => {
      if (!saved) return;
      if (saved.form) setForm(f => ({ ...f, ...saved.form }));
      if (saved.responses) setResponses(saved.responses);
      if (saved.overallObservation) setOverallObservation(saved.overallObservation);
    });
  }, [draftId]);

  const offlineDraftNotifiedRef = useRef(false);

  useEffect(() => {
    if (!draftKey) return;
    const t = setTimeout(() => setKv(draftKey, { form, responses, overallObservation }), 500);
    return () => clearTimeout(t);
  }, [form, responses, overallObservation, draftKey]);

  useEffect(() => {
    if (!draftKey) return;
    if (!navigator.onLine && !offlineDraftNotifiedRef.current) {
      offlineDraftNotifiedRef.current = true;
      ApiUtils.dispatch({
        type: SNACKBAR_OPEN,
        payload: { isNotify: true, severity: 'warning', message: "You're offline. Changes are saved as a draft on this device and will sync when you're back online." },
      });
    }
  }, [form, responses, draftKey]);

  useEffect(() => {
    const resetOfflineNotice = () => { offlineDraftNotifiedRef.current = false; };
    window.addEventListener('online', resetOfflineNotice);
    return () => window.removeEventListener('online', resetOfflineNotice);
  }, []);

  const isNonRegistered = form.farm_type_toggle === 'non_registered';

  const isNextDisabled = !form.assessment_type || (
    isNonRegistered
      ? !form.farmer_cid || !form.farmer_name || !form.farm_type || !form.farm_category || !form.dzongkhag_id || !form.gewog_id
      : !form.farm_id
  );

  const totalItems = domains.reduce((sum, d) => sum + d.items.length, 0);
  const answeredItems = Object.values(responses).filter(r =>
    r?.is_na ? !!r?.observation?.trim() : (r?.score !== undefined && r?.score !== '')
  ).length;
  const isChecklistComplete = totalItems > 0 && answeredItems === totalItems;

  const handleNext = async () => { setStep(1); await loadChecklist(); };

  const attemptSubmit = () => {
    if (draft && totalItems > 0 && !isChecklistComplete) { setShowIncompleteConfirm(true); return; }
    handleSubmit();
  };

  const confirmIncompleteSubmit = () => { setShowIncompleteConfirm(false); handleSubmit(); };

  return (
    <div className="flex-1 min-h-full bg-sage p-4 lg:p-8 overflow-auto font-sans">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-[1400px] mx-auto space-y-4">

        <div className="bg-white rounded-xl p-5 flex items-center gap-3">
          <button
            onClick={() => navigate('/assessments')}
            aria-label="Back to assessments"
            className="shrink-0 flex items-center justify-center w-9 h-9 rounded-xl bg-gray-100 hover:bg-forest-2 text-gray-500 hover:text-white transition-all duration-200"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h2 className="text-2xl font-bold text-ink">{draft ? 'Continue Assessment' : 'New Assessment'}</h2>
            <p className="text-sm text-gray-400 mt-0.5">{draft ? 'Resume and complete your draft assessment' : 'Complete all steps to create an assessment'}</p>
          </div>
        </div>

        <StepIndicator step={step} />

        <AssessmentStepContent
          step={step}
          form={form}
          onChange={setForm}
          gpsLoading={gpsLoading}
          onCaptureGps={captureGps}
          initialFarm={initialFarm}
          hideToggle={forcedToggle !== null}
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
          onDeleteEvidence={handleDeleteEvidence}
          onReplaceEvidence={handleReplaceEvidence}
        />

        <AssessmentNavBar
          step={step}
          saving={saving}
          draft={draft}
          isNextDisabled={isNextDisabled}
          isChecklistComplete={isChecklistComplete}
          answeredItems={answeredItems}
          totalItems={totalItems}
          onCancelOrBack={step === 0 ? () => navigate('/assessments') : () => setStep(0)}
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

export default CreateAssessment;
