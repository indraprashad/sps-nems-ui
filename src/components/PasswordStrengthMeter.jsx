const PasswordStrengthMeter = ({ password }) => {
  if (!password) return null;
  let s;
  if (password.length < 6) {
    s = { label: 'Weak', color: 'bg-red-400', text: 'text-red-500', w: 'w-1/3' };
  } else if (password.length < 10 || !/[A-Z]/.test(password) || !/\d/.test(password)) {
    s = { label: 'Fair', color: 'bg-amber-400', text: 'text-amber-500', w: 'w-2/3' };
  } else {
    s = { label: 'Strong', color: 'bg-emerald-500', text: 'text-emerald-600', w: 'w-full' };
  }
  return (
    <div className="mt-1.5">
      <div className="h-1 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-300 ${s.color} ${s.w}`} />
      </div>
      <span className={`text-[11px] font-semibold mt-1 block ${s.text}`}>{s.label}</span>
    </div>
  );
};

export default PasswordStrengthMeter;
