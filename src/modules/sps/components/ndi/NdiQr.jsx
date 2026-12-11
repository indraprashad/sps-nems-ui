// Demo QR-style code for the simulated Bhutan NDI proof request. It looks
// like a QR code (finder squares, timing lines, centre emblem) but encodes
// nothing: the "scan" is simulated by picking the wallet holder below it.
const N = 29; // modules per side

const rng = (seedText) => {
  let h = 2166136261;
  for (let i = 0; i < seedText.length; i++) h = Math.imul(h ^ seedText.charCodeAt(i), 16777619);
  return () => {
    h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
    return ((h >>> 0) % 1000) / 1000;
  };
};

const inFinder = (r, c) => {
  const corners = [[0, 0], [0, N - 7], [N - 7, 0]];
  return corners.some(([r0, c0]) => r >= r0 - 1 && r <= r0 + 7 && c >= c0 - 1 && c <= c0 + 7);
};
const inCentre = (r, c) => {
  const m = Math.floor(N / 2);
  return Math.abs(r - m) <= 4 && Math.abs(c - m) <= 4;
};

const Finder = ({ x, y }) => (
  <g>
    <rect x={x} y={y} width="7" height="7" fill="#111" />
    <rect x={x + 1} y={y + 1} width="5" height="5" fill="#fff" />
    <rect x={x + 2} y={y + 2} width="3" height="3" fill="#111" />
  </g>
);

export default function NdiQr({ seed, size = 240 }) {
  const next = rng(seed);
  const cells = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      if (inFinder(r, c) || inCentre(r, c)) continue;
      const timing = (r === 6 || c === 6) ? (r + c) % 2 === 0 : null;
      if (timing ?? next() < 0.5) cells.push(<rect key={`${r}-${c}`} x={c} y={r} width="1.02" height="1.02" fill="#111" />);
    }
  }
  const m = N / 2;
  return (
    <svg viewBox={`-1 -1 ${N + 2} ${N + 2}`} width={size} height={size} role="img"
      aria-label="Bhutan NDI proof request code (demo, not scannable)" shapeRendering="crispEdges">
      <rect x="-1" y="-1" width={N + 2} height={N + 2} fill="#fff" />
      {cells}
      <Finder x={0} y={0} /><Finder x={N - 7} y={0} /><Finder x={0} y={N - 7} />
      <g shapeRendering="geometricPrecision">
        <circle cx={m} cy={m} r="4.1" fill="#fff" />
        <circle cx={m} cy={m} r="3.6" fill="#17453b" />
        <circle cx={m} cy={m} r="2.7" fill="none" stroke="#7ac79c" strokeWidth="0.35" strokeDasharray="2.2 0.9" />
        <circle cx={m} cy={m} r="1.6" fill="none" stroke="#7ac79c" strokeWidth="0.35" strokeDasharray="1.4 0.7" />
        <circle cx={m} cy={m} r="0.55" fill="#7ac79c" />
      </g>
    </svg>
  );
}
