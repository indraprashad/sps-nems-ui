export const StatsCard = ({ title, value, valueColor, icon: Icon }) => (
  <div className="bg-white rounded-lg p-4 lg:p-6 shadow-sm flex items-center gap-4">
    {Icon && (
      <span className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: `${valueColor}1a` }}>
        <Icon className="w-5 h-5" style={{ color: valueColor }} />
      </span>
    )}
    <div className="min-w-0">
      <p className="text-[#8a8a8a] text-xs font-semibold tracking-widest uppercase truncate">{title}</p>
      <p className="text-2xl lg:text-3xl font-extrabold leading-tight" style={{ color: valueColor }}>{value}</p>
    </div>
  </div>
);
