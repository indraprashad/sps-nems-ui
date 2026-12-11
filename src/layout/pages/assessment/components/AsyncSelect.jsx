import { useState, useEffect, useRef, useCallback, useId } from 'react';
import { ChevronDown, X, Loader2, Search } from 'lucide-react';

const AsyncSelect = ({ id, value, displayText, onSelect, onClear, fetchOptions, placeholder = 'Search…', noResultsText = 'No results found', className = '' }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [options, setOptions] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const fetchRef = useRef(fetchOptions);
  const pageRef = useRef(1);
  const hasMoreRef = useRef(false);
  const loadingMoreRef = useRef(false);
  const queryRef = useRef(query);
  const listboxId = useId();

  useEffect(() => {
    fetchRef.current = fetchOptions;
    queryRef.current = query;
    pageRef.current = page;
    hasMoreRef.current = hasMore;
    loadingMoreRef.current = loadingMore;
  });

  useEffect(() => {
    const handler = e => { if (!containerRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    if (!open) return;
    setOptions([]);
    setPage(1);
    setHasMore(false);
    setLoading(true);
    let ignore = false;
    const t = setTimeout(async () => {
      try {
        const res = await fetchRef.current(queryRef.current, 1);
        if (ignore) return;
        setOptions(res.items ?? []);
        setHasMore(res.hasMore ?? false);
      } catch { if (!ignore) setOptions([]); } finally { if (!ignore) setLoading(false); }
    }, 300);
    return () => { ignore = true; clearTimeout(t); setLoading(false); };
  }, [query, open]);

  const loadMore = useCallback(async () => {
    if (loadingMoreRef.current || !hasMoreRef.current) return;
    const nextPage = pageRef.current + 1;
    setLoadingMore(true);
    loadingMoreRef.current = true;
    try {
      const res = await fetchRef.current(queryRef.current, nextPage);
      setOptions(prev => [...prev, ...(res.items ?? [])]);
      setHasMore(res.hasMore ?? false);
      setPage(nextPage);
    } catch { /* ApiUtils already showed the error. */ } finally { setLoadingMore(false); loadingMoreRef.current = false; }
  }, []);

  const handleScroll = useCallback((e) => {
    const el = e.currentTarget;
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 60) loadMore();
  }, [loadMore]);

  const openDropdown = () => {
    setOpen(true);
    setQuery('');
    setOptions([]);
    setPage(1);
    setHasMore(false);
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const handleSelect = (opt) => {
    onSelect(opt);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {/* Sonar S6819 suggests <input list=…>/<datalist> here, but this widget needs async debounced
          search, paginated infinite scroll and custom two-line option rendering that a datalist
          cannot support — a real native-element rewrite would risk changing behavior, so kept as-is. */}
      <div
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={listboxId}
        tabIndex={0}
        className="w-full flex items-center justify-between border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white cursor-pointer hover:border-forest-2/60 transition min-h-[38px]"
        onClick={openDropdown}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDropdown(); }
        }}
      >
        {value && displayText ? (
          <span className="flex-1 font-semibold text-ink truncate">{displayText}</span>
        ) : (
          <span className="flex-1 text-gray-400">{placeholder}</span>
        )}
        <div className="flex items-center gap-1.5 shrink-0 ml-2">
          {value && (
            <button
              type="button"
              aria-label="Clear selection"
              onClick={e => { e.stopPropagation(); onClear(); }}
              className="text-gray-300 hover:text-red-400 transition"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <ChevronDown className={`w-4 h-4 text-gray-400 transition-transform duration-150 ${open ? 'rotate-180' : ''}`} />
        </div>
      </div>

      {open && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden">
          <div className="flex items-center gap-2 px-3 py-2 border-b border-gray-100">
            <Search className="w-3.5 h-3.5 text-gray-400 shrink-0" />
            <input
              ref={inputRef}
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Type to search…"
              className="flex-1 text-sm outline-none text-ink placeholder-gray-400 bg-transparent"
            />
            {loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-forest-2 shrink-0" />}
          </div>
          {/* Not a native <select>/<datalist>: this list is virtualized-by-scroll (paginated fetch on scroll)
              and renders a custom two-line option (primary/secondary text), which native list elements
              cannot do without a larger rewrite that risks changing this component's behavior. */}
          <div id={listboxId} role="listbox" ref={listRef} className="max-h-52 overflow-y-auto" onScroll={handleScroll}>
            {!loading && options.length === 0 && (
              <p className="text-center py-5 text-xs text-gray-400">{noResultsText}</p>
            )}
            {options.map(opt => (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelect(opt)}
                className="w-full text-left px-4 py-2.5 hover:bg-sage transition-colors border-b border-gray-50 last:border-0"
              >
                <p className="text-sm font-semibold text-ink">{opt.primary}</p>
                {opt.secondary && <p className="text-xs text-gray-400 mt-0.5">{opt.secondary}</p>}
              </button>
            ))}
            {loadingMore && (
              <div className="flex justify-center py-2">
                <Loader2 className="w-4 h-4 animate-spin text-forest-2" />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AsyncSelect;
