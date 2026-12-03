/**
 * Decorative QR-style pattern for the demo checkout. It encodes nothing and cannot be paid;
 * it only shows where the real QRIS code from the payment gateway will appear.
 */
const SIZE = 29;

function seeded(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    return ((h >>> 0) % 1000) / 1000;
  };
}

function inFinder(x: number, y: number) {
  const corner = (cx: number, cy: number) => x >= cx && x < cx + 8 && y >= cy && y < cy + 8;
  return corner(0, 0) || corner(SIZE - 8, 0) || corner(0, SIZE - 8);
}

function inCenter(x: number, y: number) {
  const c = Math.floor(SIZE / 2);
  return Math.abs(x - c) <= 4 && Math.abs(y - c) <= 2;
}

export function DemoQr({ seed, className }: { seed: string; className?: string }) {
  const rand = seeded(seed);
  const cells: { x: number; y: number }[] = [];
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const r = rand();
      if (!inFinder(x, y) && !inCenter(x, y) && r > 0.52) cells.push({ x, y });
    }

  const finder = (x: number, y: number) => (
    <g key={`${x}-${y}`}>
      <rect x={x} y={y} width={7} height={7} rx={1.6} fill="#0F172A" />
      <rect x={x + 1} y={y + 1} width={5} height={5} rx={1.1} fill="#fff" />
      <rect x={x + 2} y={y + 2} width={3} height={3} rx={0.8} fill="#0F172A" />
    </g>
  );

  const c = Math.floor(SIZE / 2);
  return (
    <svg viewBox={`-1 -1 ${SIZE + 2} ${SIZE + 2}`} className={className} role="img" aria-label="Contoh kode QR (demo, tidak bisa dipindai untuk membayar)">
      <rect x={-1} y={-1} width={SIZE + 2} height={SIZE + 2} fill="#fff" />
      {cells.map(({ x, y }) => (
        <rect key={`${x}-${y}`} x={x + 0.08} y={y + 0.08} width={0.84} height={0.84} rx={0.22} fill="#0F172A" />
      ))}
      {finder(0, 0)}
      {finder(SIZE - 7, 0)}
      {finder(0, SIZE - 7)}
      <rect x={c - 4} y={c - 2} width={9} height={5} rx={1.2} fill="#16A34A" />
      <text x={c + 0.5} y={c + 1.25} textAnchor="middle" fontSize={2.6} fontWeight={700} fill="#fff" fontFamily="sans-serif" letterSpacing={0.3}>
        DEMO
      </text>
    </svg>
  );
}
