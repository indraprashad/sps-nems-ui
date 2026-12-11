import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Download, CheckCircle2, AlertCircle, FileText } from 'lucide-react';
import { Inp, Sel, Btn, Field } from './components/ui';
import { exportPdf } from '../../../services/reportServices';
import { useDzongkhags } from '../../../hooks/useDzongkhags';
import { FARM_TYPES } from '../farm/farmConstants';
import { downloadBlobResponse } from '../../../utils/downloadBlob';

const COMPLIANCE_OPTIONS = [
  { value: 'compliant', label: 'Compliant' },
  { value: 'non_compliant', label: 'Non-Compliant' },
];

const STATUS = { idle: 'idle', loading: 'loading', done: 'done', error: 'error' };

const renderExportButtonContent = (status) => {
  if (status === STATUS.done) {
    return (
      <motion.span key="done" initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex items-center gap-1.5">
        <CheckCircle2 className="w-4 h-4" /> Downloaded
      </motion.span>
    );
  }
  if (status === STATUS.error) {
    return (
      <motion.span key="error" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-1.5">
        <AlertCircle className="w-4 h-4" /> Export Failed
      </motion.span>
    );
  }
  if (status === STATUS.loading) {
    return (
      <motion.span key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-1.5">
        <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" /> Exporting…
      </motion.span>
    );
  }
  return (
    <motion.span key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-1.5">
      <Download className="w-4 h-4" /> Export to Excel
    </motion.span>
  );
};

const Reports = () => {
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [dzongkhagId, setDzongkhagId] = useState('');
  const [farmType, setFarmType] = useState('');
  const [complianceStatus, setComplianceStatus] = useState('');
  const dzongkhags = useDzongkhags();
  const [status, setStatus] = useState(STATUS.idle);
  const resetStatusTimerRef = useRef(null);

  useEffect(() => () => clearTimeout(resetStatusTimerRef.current), []);

  const handleExport = async () => {
    if (status === STATUS.loading) return;
    setStatus(STATUS.loading);
    try {
      const params = {};
      
      if (dateFrom) params.date_from = new Date(dateFrom).toISOString().replace('Z', '');
      if (dateTo) {
        const exclusiveEnd = new Date(dateTo);
        exclusiveEnd.setDate(exclusiveEnd.getDate() + 1);
        params.date_to = exclusiveEnd.toISOString().replace('Z', '');
      }
      if (dzongkhagId) params.dzongkhag_id = dzongkhagId;
      if (farmType) params.farm_type = farmType;
      if (complianceStatus) params.compliance_status = complianceStatus;

      const res = await exportPdf(params);
      downloadBlobResponse(res, `bfda-assessments-${new Date().toISOString().slice(0, 10)}`);

      setStatus(STATUS.done);
      resetStatusTimerRef.current = setTimeout(() => setStatus(STATUS.idle), 2500);
    } catch {
      setStatus(STATUS.error);
      resetStatusTimerRef.current = setTimeout(() => setStatus(STATUS.idle), 2500);
    }
  };

  const isLoading = status === STATUS.loading;

  return (
    <div className="flex-1 min-h-full bg-sage p-4 lg:p-8 overflow-auto font-sans">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-[1100px] mx-auto space-y-4"
      >
        <div className="bg-white rounded-xl p-5">
          <h2 className="text-2xl font-bold text-ink">Reports</h2>
          <p className="text-sm text-gray-400 mt-0.5">Export assessment data to excel for offline analysis</p>
        </div>

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-emerald-50 text-emerald-600">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-ink">Assessment Export</h3>
              <p className="text-xs text-gray-400 mt-0.5">All assessed farms matching the filters below, exported as Excel.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
            <Field label="Assessed From">
              <Inp type="date" value={dateFrom} disabled={isLoading} onChange={e => setDateFrom(e.target.value)} />
            </Field>
            <Field label="Assessed To">
              <Inp type="date" value={dateTo} disabled={isLoading} onChange={e => setDateTo(e.target.value)} />
            </Field>
            <Field label="Dzongkhag">
              <Sel value={dzongkhagId} onChange={setDzongkhagId} disabled={isLoading} className="w-full">
                <option value="">All Dzongkhags</option>
                {dzongkhags.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Sel>
            </Field>
            <Field label="Farm Type">
              <Sel value={farmType} onChange={setFarmType} disabled={isLoading} className="w-full">
                <option value="">All Farm Types</option>
                {FARM_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
              </Sel>
            </Field>
            <Field label="Compliance Status">
              <Sel value={complianceStatus} onChange={setComplianceStatus} disabled={isLoading} className="w-full">
                <option value="">All Statuses</option>
                {COMPLIANCE_OPTIONS.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </Sel>
            </Field>
          </div>

          <Btn onClick={handleExport} disabled={isLoading} className="w-full sm:w-auto justify-center">
            <AnimatePresence mode="wait" initial={false}>
              {renderExportButtonContent(status)}
            </AnimatePresence>
          </Btn>
        </div>

        <div className="flex items-start gap-2 bg-amber-50 border border-amber-100 rounded-xl p-4 text-xs text-amber-700">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>The export is scoped to your access level. Contact an administrator if the file is empty.</span>
        </div>
      </motion.div>
    </div>
  );
};

export default Reports;
