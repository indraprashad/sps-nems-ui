import { useCallback, useState } from 'react';
import { getChecklist, getScoringConfig } from '../../../../services/assessmentServices';
import { CHECKLIST_VERSION, SCORE_OPTIONS as FALLBACK_SCORE_OPTIONS } from '../assessmentConstants';
import { BAND_ORDER, BAND_META } from '../../settings/scoringConfigConstants';
import { NC_STATUS_ACTIVE } from '../../non-compliance/nonComplianceConstants';

const useAssessmentChecklist = (parent = null) => {
  const [domains, setDomains] = useState([]);
  const [scoreOptions, setScoreOptions] = useState(FALLBACK_SCORE_OPTIONS);
  const [loadingChecklist, setLoadingChecklist] = useState(false);
  const [checklistError, setChecklistError] = useState(false);

  const loadChecklist = useCallback(async () => {
    setLoadingChecklist(true);
    setChecklistError(false);
    try {
      const [checklistRes, configRes] = await Promise.allSettled([
        getChecklist({ version: CHECKLIST_VERSION }),
        getScoringConfig(),
      ]);

      if (checklistRes.status === 'rejected') {
        setChecklistError(true);
        return;
      }

      if (configRes.status === 'fulfilled') {
        const bands = (configRes.value.data ?? []).length > 0 ? configRes.value.data : null;
        if (bands) {
          const sorted = BAND_ORDER.map(b => bands.find(i => i.band === b)).filter(Boolean);
          setScoreOptions(sorted.map((b, i) => ({
            value: i,
            label: `${i} – ${BAND_META[b.band]?.label ?? b.band}`,
            color: b.ui_color_hex,
          })));
        }
      }

      const allDomains = checklistRes.value.data.domains ?? [];

      if (!parent) {
        setDomains(allDomains);
        return;
      }

      const activeNcIds = new Set(
        (parent?.non_compliances ?? [])
          .filter(nc => nc.status === NC_STATUS_ACTIVE)
          .map(nc => nc.checklist_item_id)
      );
      const previousResponses = new Map(
        (parent?.responses ?? []).map(r => [r.checklist_item_id, r])
      );
      const filtered = activeNcIds.size > 0
        ? allDomains
          .map(d => ({
            ...d,
            items: d.items
              .filter(item => activeNcIds.has(item.item_id))
              .map(item => {
                const prev = previousResponses.get(item.item_id);
                return prev
                  ? { ...item, previousScore: prev.score, previousObservation: prev.observation ?? '' }
                  : item;
              }),
          }))
          .filter(d => d.items.length > 0)
        : allDomains;
      setDomains(filtered);
    } finally {
      setLoadingChecklist(false);
    }
  }, [parent]);

  return { domains, loadingChecklist, checklistError, scoreOptions, loadChecklist };
};

export default useAssessmentChecklist;
