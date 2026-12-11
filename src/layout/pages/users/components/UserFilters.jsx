import { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { Inp, Sel } from './ui';
import { ROLES } from '../userConstants';

const SEARCH_DEBOUNCE_MS = 400;

const UserFilters = ({ searchTerm, filterRole, filterActive, onSearchChange, onRoleChange, onActiveChange }) => {
  const [localSearch, setLocalSearch] = useState(searchTerm);
  const debounceRef = useRef(null);

  useEffect(() => { setLocalSearch(searchTerm); }, [searchTerm]);
  useEffect(() => () => clearTimeout(debounceRef.current), []);

  const handleSearchChange = (val) => {
    setLocalSearch(val);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => onSearchChange(val), SEARCH_DEBOUNCE_MS);
  };

  return (
  <div className="bg-white p-4 rounded-xl flex flex-col lg:flex-row gap-3">
    <div className="flex-1 relative">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
      <Inp
        className="pl-9"
        placeholder="Search by name or email…"
        value={localSearch}
        onChange={e => handleSearchChange(e.target.value)}
      />
    </div>
    <Sel value={filterRole} onChange={onRoleChange} className="w-full lg:w-44">
      <option value="">All Roles</option>
      {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
    </Sel>
    <Sel value={filterActive} onChange={onActiveChange} className="w-full lg:w-36">
      <option value="">All Status</option>
      <option value="true">Active</option>
      <option value="false">Inactive</option>
    </Sel>
  </div>
  );
};

export default UserFilters;
