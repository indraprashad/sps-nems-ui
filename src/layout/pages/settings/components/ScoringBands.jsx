import { BAND_META, BAND_ORDER } from '../scoringConfigConstants';

const Inp = ({ className = '', ...props }) => (
  <input
    className={`w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-ink bg-white focus:outline-none focus:ring-2 focus:ring-forest-2/30 focus:border-forest-2 transition ${className}`}
    {...props}
  />
);

const updateBand = (onChange, targetBand, patch) =>
  onChange(prev => prev.map(x => x.band === targetBand.band ? { ...x, ...patch } : x));

const ScoringBands = ({ bands, loading, onChange }) => {
  if (loading) {
    return (
      <div className="space-y-2">
        {BAND_ORDER.map(b => <div key={b} className="h-12 bg-gray-100 rounded-lg animate-pulse" />)}
      </div>
    );
  }

  return (
    <>
      <div className="hidden sm:block overflow-x-auto rounded-xl border border-gray-100">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-gray-400 text-xs uppercase tracking-wider">
              <th className="px-4 py-3 text-left font-semibold">Band</th>
              <th className="px-4 py-3 text-left font-semibold">Min Score (%)</th>
              <th className="px-4 py-3 text-left font-semibold">Max Score (%)</th>
              <th className="px-4 py-3 text-left font-semibold">Colour</th>
            </tr>
          </thead>
          <tbody>
            {bands.map((b, i) => {
              const meta = BAND_META[b.band] ?? { label: b.band, defaultColor: '#6b7280' };
              const color = b.ui_color_hex || meta.defaultColor;
              const update = (patch) => updateBand(onChange, b, patch);
              return (
                <tr key={b.band} className={`border-t border-gray-100 ${i % 2 === 1 ? 'bg-gray-50/50' : 'bg-white'}`}>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color }} />
                      <span className="font-semibold text-ink">{meta.label}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Inp
                      type="number" min={0} max={100} step="any"
                      value={b.min_score}
                      onChange={e => update({ min_score: Number(e.target.value) })}
                      className="w-32"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <Inp
                      type="number" min={0} max={100} step="any"
                      value={b.max_score}
                      onChange={e => update({ max_score: Number(e.target.value) })}
                      className="w-32"
                    />
                  </td>
                  <td className="px-4 py-3">
                    <input
                      type="color"
                      value={color}
                      onChange={e => update({ ui_color_hex: e.target.value })}
                      className="w-9 h-9 rounded-lg border border-gray-200 cursor-pointer p-0.5 bg-white"
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="sm:hidden divide-y divide-gray-100 rounded-xl border border-gray-100 overflow-hidden">
        {bands.map(b => {
          const meta = BAND_META[b.band] ?? { label: b.band, defaultColor: '#6b7280' };
          const color = b.ui_color_hex || meta.defaultColor;
          const update = (patch) => updateBand(onChange, b, patch);
          return (
            <div key={b.band} className="p-4 space-y-3 bg-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color }} />
                  <span className="font-semibold text-ink text-sm">{meta.label}</span>
                </div>
                <input
                  type="color"
                  value={color}
                  onChange={e => update({ ui_color_hex: e.target.value })}
                  className="w-8 h-8 rounded-lg border border-gray-200 cursor-pointer p-0.5 bg-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs text-gray-400 mb-1 block">Min Score (%)</span>
                  <Inp
                    type="number" min={0} max={100} step="any"
                    value={b.min_score}
                    onChange={e => update({ min_score: Number(e.target.value) })}
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-gray-400 mb-1 block">Max Score (%)</span>
                  <Inp
                    type="number" min={0} max={100} step="any"
                    value={b.max_score}
                    onChange={e => update({ max_score: Number(e.target.value) })}
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
};

export default ScoringBands;
