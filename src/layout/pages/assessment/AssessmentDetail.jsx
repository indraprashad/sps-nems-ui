import { useState, useEffect, useMemo, useContext } from 'react';
import { useParams, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { StateContext, DispatchContext } from '../../../store';
import { SNACKBAR_OPEN } from '../../../reducers';
import { motion } from 'motion/react';
import { assessmentAction, submitAssessment, notifyFollowUpNc, pushAssessmentToPpfrs } from '../../../services/assessmentServices';
import { farmAction } from '../../../services/farmServices';
import { getImprovementNotice, getComplianceReport, getSuspensionReport } from '../../../services/reportServices';
import { downloadBlobResponse } from '../../../utils/downloadBlob';
import { Sk } from './components/ui';
import AssessmentDetailHeader from './components/AssessmentDetailHeader';
import AssessmentDetailTabs from './components/AssessmentDetailTabs';
import AssessmentDetailMobileTabs from './components/AssessmentDetailMobileTabs';
import AssessmentTabFarm from './components/AssessmentTabFarm';
import AssessmentTabInfo from './components/AssessmentTabInfo';
import AssessmentTabPastRecords from './components/AssessmentTabPastRecords';
import AssessmentTabScoring from './components/AssessmentTabScoring';
import AssessmentTabNonCompliances from './components/AssessmentTabNonCompliances';
import AssessmentTabChecklist from './components/AssessmentTabChecklist';
import { NC_STATUS_ACTIVE } from '../non-compliance/nonComplianceConstants';

// Fixed-length placeholder lists for loading skeletons — keyed by literal
// identifiers (not array index) since these rows never reorder or change.
const SKELETON_TAB_KEYS = ['sk-tab-1', 'sk-tab-2', 'sk-tab-3', 'sk-tab-4'];
const SKELETON_FIELD_KEYS = ['sk-field-1', 'sk-field-2', 'sk-field-3', 'sk-field-4', 'sk-field-5', 'sk-field-6'];

const AssessmentDetail = () => {
  const { assessment_id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useContext(StateContext);
  const dispatch = useContext(DispatchContext);
  const [assessment, setAssessment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pastAssessments, setPastAssessments] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [notifying, setNotifying] = useState(false);
  const [pushingPpfrs, setPushingPpfrs] = useState(false);
  const [downloadingNotice, setDownloadingNotice] = useState(false);
  const [downloadingComplianceReport, setDownloadingComplianceReport] = useState(false);
  const [downloadingSuspensionReport, setDownloadingSuspensionReport] = useState(false);
  const [openDomain, setOpenDomain] = useState(null);
  const [searchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') ?? 'farm';
  const setActiveTab = (tab) => navigate({ search: `?tab=${tab}` }, { replace: true, state: location.state });

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setAssessment(null);
    assessmentAction('GET', assessment_id, null, null)
      .then(res => { if (!ignore) setAssessment(res.data); })
      .catch(() => { })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [assessment_id]);

  useEffect(() => {
    if (!assessment?.farm_id) { setPastAssessments([]); return; }
    let ignore = false;
    farmAction('GET', assessment.farm_id, null, null)
      .then(res => {
        if (ignore) return;
        setPastAssessments((res.data?.assessments ?? []).filter(a => a.id !== assessment.id));
      })
      .catch(() => { if (!ignore) setPastAssessments([]); });
    return () => { ignore = true; };
  }, [assessment?.farm_id, assessment?.id]);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await submitAssessment(assessment.id);
      const res = await assessmentAction('GET', assessment_id, null, null);
      setAssessment(res.data);
    } catch { /* ApiUtils already showed the error. */ } finally { setSubmitting(false); }
  };

  const handleNotifyNc = async () => {
    setNotifying(true);
    try {
      const res = await notifyFollowUpNc(assessment.id);
      dispatch({ type: SNACKBAR_OPEN, payload: { isNotify: true, severity: 'success', message: res.message } });
    } catch { /* ApiUtils already showed the error. */ } finally { setNotifying(false); }
  };

  const handlePushToPpfrs = async () => {
    setPushingPpfrs(true);
    try {
      const res = await pushAssessmentToPpfrs(assessment.id);
      setAssessment(prev => ({ ...prev, ...res.data }));
      dispatch({ type: SNACKBAR_OPEN, payload: { isNotify: true, severity: 'success', message: res.message || 'Assessment pushed to PPFRS.' } });
    } catch (err) {
      dispatch({ type: SNACKBAR_OPEN, payload: { isNotify: true, severity: 'error', message: typeof err === 'string' ? err : 'Failed to push assessment to PPFRS.' } });
    } finally {
      setPushingPpfrs(false);
    }
  };

  const handleDownloadNotice = async () => {
    setDownloadingNotice(true);
    try {
      const res = await getImprovementNotice(assessment.id);
      downloadBlobResponse(res, `improvement-notice-${assessment.reference_no || assessment.id}`);
    } catch (err) {
      dispatch({ type: SNACKBAR_OPEN, payload: { isNotify: true, severity: 'error', message: typeof err === 'string' ? err : 'Failed to download improvement notice.' } });
    } finally {
      setDownloadingNotice(false);
    }
  };

  const handleDownloadComplianceReport = async () => {
    setDownloadingComplianceReport(true);
    try {
      const res = await getComplianceReport(assessment.id);
      downloadBlobResponse(res, `compliance-report-${assessment.reference_no || assessment.id}`);
    } catch (err) {
      dispatch({ type: SNACKBAR_OPEN, payload: { isNotify: true, severity: 'error', message: typeof err === 'string' ? err : 'Failed to download compliance report.' } });
    } finally {
      setDownloadingComplianceReport(false);
    }
  };

  const handleDownloadSuspensionReport = async () => {
    setDownloadingSuspensionReport(true);
    try {
      const res = await getSuspensionReport(assessment.id);
      downloadBlobResponse(res, `suspension-report-${assessment.reference_no || assessment.id}`);
    } catch (err) {
      dispatch({ type: SNACKBAR_OPEN, payload: { isNotify: true, severity: 'error', message: typeof err === 'string' ? err : 'Failed to download suspension report.' } });
    } finally {
      setDownloadingSuspensionReport(false);
    }
  };

  const responsesByDomain = useMemo(() =>
    (assessment?.responses ?? []).reduce((acc, r) => {
      acc[r.domain] ??= [];
      acc[r.domain].push(r);
      return acc;
    }, {}),
    [assessment?.responses]);

  const responseByItemId = useMemo(() =>
    Object.fromEntries((assessment?.responses ?? []).map(r => [r.checklist_item_id, r])),
    [assessment?.responses]);

  const evidenceByItem = useMemo(() =>
    (assessment?.responses ?? []).reduce((acc, r) => {
      if (r.evidence?.length) acc[r.checklist_item_id] = r.evidence;
      return acc;
    }, {}),
    [assessment?.responses]);

  if (loading) return (
    <div className="flex-1 min-h-full bg-sage p-4 lg:p-8 overflow-auto font-sans">
      <div className="max-w-[1100px] mx-auto space-y-4">
        <div className="bg-white rounded-xl p-5 flex items-start gap-3">
          <Sk className="w-5 h-5 rounded mt-0.5 shrink-0" />
          <div className="space-y-2 flex-1"><Sk className="h-7 w-52" /><Sk className="h-4 w-64" /></div>
        </div>
        <div className="bg-white rounded-xl p-5">
          <div className="flex gap-3">
            {SKELETON_TAB_KEYS.map(key => <Sk key={key} className="h-8 w-28 rounded-lg" />)}
          </div>
        </div>
        <div className="bg-white rounded-xl p-5 space-y-4">
          <Sk className="h-4 w-36" />
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-4">
            {SKELETON_FIELD_KEYS.map(key => (
              <div key={key} className="space-y-1.5"><Sk className="h-3 w-20" /><Sk className="h-4 w-28" /></div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  if (!assessment) return (
    <div className="flex-1 flex items-center justify-center bg-sage">
      <p className="text-gray-400 text-sm">Assessment not found</p>
    </div>
  );

  const ncItems = assessment.non_compliances ?? [];
  const activeNcs = ncItems.filter(nc => nc.status === NC_STATUS_ACTIVE);
  const closedNcs = ncItems.filter(nc => nc.status !== NC_STATUS_ACTIVE);

  return (
    <div className="flex-1 min-h-full bg-sage p-4 pb-20 sm:pb-4 lg:p-8 overflow-auto font-sans">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="max-w-[1100px] mx-auto space-y-4">

        <AssessmentDetailHeader
          assessment={assessment}
          user={user}
          submitting={submitting}
          notifying={notifying}
          pushingPpfrs={pushingPpfrs}
          downloadingNotice={downloadingNotice}
          downloadingComplianceReport={downloadingComplianceReport}
          downloadingSuspensionReport={downloadingSuspensionReport}
          onPushToPpfrs={handlePushToPpfrs}
          onSubmit={handleSubmit}
          onNotifyNc={handleNotifyNc}
          onDownloadNotice={handleDownloadNotice}
          onDownloadComplianceReport={handleDownloadComplianceReport}
          onDownloadSuspensionReport={handleDownloadSuspensionReport}
        />

        <AssessmentDetailTabs
          ncCount={ncItems.length}
          activeNcCount={activeNcs.length}
          assessmentType={assessment.assessment_type}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />

        {activeTab === 'farm' && <AssessmentTabFarm farm={assessment.farm} />}
        {activeTab === 'assessment_info' && <AssessmentTabInfo assessment={assessment} />}
        {activeTab === 'past_assessments' && <AssessmentTabPastRecords pastAssessments={pastAssessments} />}
        {activeTab === 'scoring' && <AssessmentTabScoring assessment={assessment} />}
        {activeTab === 'non_compliances' && (
          <AssessmentTabNonCompliances
            activeNcs={activeNcs}
            closedNcs={closedNcs}
            ncItems={ncItems}
            responseByItemId={responseByItemId}
          />
        )}
        {activeTab === 'checklist' && (
          <AssessmentTabChecklist
            responsesByDomain={responsesByDomain}
            evidenceByItem={evidenceByItem}
            openDomain={openDomain}
            onToggleDomain={d => setOpenDomain(prev => prev === d ? null : d)}
            overallObservation={assessment.overall_observation}
          />
        )}

      </motion.div>

      <AssessmentDetailMobileTabs
        ncCount={ncItems.length}
        activeNcCount={activeNcs.length}
        assessmentType={assessment.assessment_type}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />
    </div>
  );
};

export default AssessmentDetail;
