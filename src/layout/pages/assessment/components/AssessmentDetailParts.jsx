export const Chip = ({ value, colorMap, label }) => (
  <span className="px-2 py-0.5 rounded-full text-xs font-semibold capitalize"
    style={{ background: `${colorMap[value] ?? '#6b7280'}18`, color: colorMap[value] ?? '#6b7280' }}>
    {label ?? value?.replace(/_/g, ' ') ?? '—'}
  </span>
);

export const Card = ({ title, color = 'text-forest-2', action, children }) => (
  <div className="bg-white rounded-xl p-5 space-y-4">
    <div className="flex items-center justify-between border-b border-gray-100 pb-3">
      <p className={`text-xs font-bold ${color} uppercase tracking-widest`}>{title}</p>
      {action}
    </div>
    {children}
  </div>
);
