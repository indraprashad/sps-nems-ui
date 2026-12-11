import { useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import { Inp, Sel } from './ui';
import { getGewogs } from '../../../../services/locationServices';
import { useDzongkhags } from '../../../../hooks/useDzongkhags';

const REG_STATUSES = [
  { value: 'registered', label: 'Registered' },
  { value: 'deregistered', label: 'Deregistered' },
  { value: 'non_registered', label: 'Non-registered' },
];

const SEARCH_DEBOUNCE_MS = 400;

const FarmFilters = ({
  searchTerm, registrationStatus, dzongkhagId, gewogId, employeeId,
  onSearchChange, onRegistrationStatusChange,
  onDzongkhagChange, onGewogChange, onEmployeeIdChange,
}) => {
  const dzongkhags = useDzongkhags();
  const [gewogs, setGewogs] = useState([]);
  const [searchInput, setSearchInput] = useState(searchTerm);
  const [employeeIdInput, setEmployeeIdInput] = useState(employeeId);

  useEffect(() => {
    setSearchInput(searchTerm);
  }, [searchTerm]);

  useEffect(() => {
    if (searchInput === searchTerm) return;
    const timer = setTimeout(() => onSearchChange(searchInput), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [searchInput, searchTerm, onSearchChange]);

  useEffect(() => {
    setEmployeeIdInput(employeeId);
  }, [employeeId]);

  useEffect(() => {
    if (employeeIdInput === employeeId) return;
    const timer = setTimeout(() => onEmployeeIdChange(employeeIdInput), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [employeeIdInput, employeeId, onEmployeeIdChange]);

  useEffect(() => {
    setGewogs([]);
    if (dzongkhagId) getGewogs(dzongkhagId).then(res => setGewogs(res.data ?? [])).catch(() => { });
  }, [dzongkhagId]);

  const handleDzongkhag = (id) => {
    onDzongkhagChange(id);
  };

  return (
    <div className="bg-white p-4 rounded-xl space-y-3">
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <Inp
            className="pl-9"
            placeholder="Search by application no, CID, location…"
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
          />
        </div>
        <Inp
          className="w-full lg:w-48"
          placeholder="Filter by employee ID…"
          value={employeeIdInput}
          onChange={e => setEmployeeIdInput(e.target.value)}
        />
        <Sel value={registrationStatus} onChange={onRegistrationStatusChange} className="w-full lg:w-48">
          <option value="">All Registrations</option>
          {REG_STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
        </Sel>
      </div>
      <div className="flex flex-col lg:flex-row gap-3">
        <Sel value={dzongkhagId} onChange={handleDzongkhag} className="w-full lg:w-56">
          <option value="">All Dzongkhags</option>
          {dzongkhags.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
        </Sel>
        <Sel value={gewogId} onChange={onGewogChange} className="w-full lg:w-56" disabled={!dzongkhagId || gewogs.length === 0}>
          <option value="">All Gewogs</option>
          {gewogs.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
        </Sel>
      </div>
    </div>
  );
};

export default FarmFilters;
