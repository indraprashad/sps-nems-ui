import { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { Inp, Sel } from './ui';
import { ASSESSMENT_TYPES } from '../assessmentConstants';
import { getGewogs, getVillages } from '../../../../services/locationServices';
import { useDzongkhags } from '../../../../hooks/useDzongkhags';

const DEBOUNCE_MS = 400;

const AssessmentFilters = ({
  searchTerm, filterType, employeeId, dzongkhagId, gewogId, villageId,
  onSearchChange, onTypeChange, onEmployeeIdChange,
  onDzongkhagChange, onGewogChange, onVillageChange,
}) => {
  const [localSearch, setLocalSearch] = useState(searchTerm);
  const [localEmployeeId, setLocalEmployeeId] = useState(employeeId);
  const searchDebounceRef = useRef(null);
  const employeeIdDebounceRef = useRef(null);
  const dzongkhags = useDzongkhags();
  const [gewogs, setGewogs] = useState([]);
  const [villages, setVillages] = useState([]);

  useEffect(() => { setLocalSearch(searchTerm); }, [searchTerm]);
  useEffect(() => { setLocalEmployeeId(employeeId); }, [employeeId]);
  useEffect(() => () => {
    clearTimeout(searchDebounceRef.current);
    clearTimeout(employeeIdDebounceRef.current);
  }, []);

  useEffect(() => {
    setGewogs([]);
    if (dzongkhagId) getGewogs(dzongkhagId).then(res => setGewogs(res.data ?? [])).catch(() => { });
  }, [dzongkhagId]);

  useEffect(() => {
    setVillages([]);
    if (gewogId) getVillages(gewogId).then(res => setVillages(res.data ?? [])).catch(() => { });
  }, [gewogId]);

  const handleSearchChange = (val) => {
    setLocalSearch(val);
    clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => onSearchChange(val), DEBOUNCE_MS);
  };

  const handleEmployeeIdChange = (val) => {
    setLocalEmployeeId(val);
    clearTimeout(employeeIdDebounceRef.current);
    employeeIdDebounceRef.current = setTimeout(() => onEmployeeIdChange(val), DEBOUNCE_MS);
  };

  return (
    <div className="bg-white p-4 rounded-xl space-y-3">
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <Inp
            className="pl-9"
            placeholder="Search by owner name or CID…"
            value={localSearch}
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
        <Inp
          className="w-full lg:w-48"
          placeholder="Filter by employee ID…"
          value={localEmployeeId}
          onChange={e => handleEmployeeIdChange(e.target.value)}
        />
        <Sel value={filterType} onChange={onTypeChange} className="w-full lg:w-52">
          <option value="">All Types</option>
          {ASSESSMENT_TYPES.filter(t => t.value !== 'new_assessment').map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </Sel>
      </div>
      <div className="flex flex-col lg:flex-row gap-3">
        <Sel value={dzongkhagId} onChange={onDzongkhagChange} className="w-full lg:w-56">
          <option value="">All Dzongkhags</option>
          {dzongkhags.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
        </Sel>
        <Sel value={gewogId} onChange={onGewogChange} className="w-full lg:w-56" disabled={!dzongkhagId || gewogs.length === 0}>
          <option value="">All Gewogs</option>
          {gewogs.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
        </Sel>
        <Sel value={villageId} onChange={onVillageChange} className="w-full lg:w-56" disabled={!gewogId || villages.length === 0}>
          <option value="">All Villages</option>
          {villages.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
        </Sel>
      </div>
    </div>
  );
};

export default AssessmentFilters;
