import { COLOR_HEX_MAP } from '../data/assets';
import { ItemKind, ShapeColor, ShapeKind } from '../types/math';

export function ItemSvg({
  item,
  size = 48,
  crossed = false,
}: {
  item: ItemKind;
  size?: number;
  crossed?: boolean;
}) {
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 64 64" width={size} height={size} className={crossed ? 'opacity-35 grayscale-[40%]' : ''}>
        {item === 'apple' && (
          <g>
            <path d="M32 16 C32 9, 41 7, 44 10 C42 15, 36 17, 32 16Z" fill="#16A34A" stroke="#15803D" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M32 18 C32 12, 31 9, 29 7" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            <path d="M32 20 C24 14, 12 20, 13 35 C14 48, 23 56, 30 53 C31 52.5, 33 52.5, 34 53 C41 56, 50 48, 51 35 C52 20, 40 14, 32 20Z" fill="#EF4444" stroke="#B91C1C" strokeWidth="3" strokeLinejoin="round" />
            <ellipse cx="23" cy="29" rx="3.5" ry="6" transform="rotate(-18 23 29)" fill="#FCA5A5" opacity="0.85" />
          </g>
        )}
        {item === 'orange' && (
          <g>
            <path d="M32 15 C34 8, 43 7, 46 11 C43 16, 37 18, 32 15Z" fill="#22C55E" stroke="#15803D" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="32" cy="35" r="20" fill="#F97316" stroke="#C2410C" strokeWidth="3" />
            <ellipse cx="25" cy="26" rx="4" ry="5.5" transform="rotate(-25 25 26)" fill="#FED7AA" opacity="0.75" />
            <circle cx="39" cy="40" r="1.5" fill="#C2410C" />
            <circle cx="42" cy="34" r="1.5" fill="#C2410C" />
            <circle cx="35" cy="44" r="1.5" fill="#C2410C" />
          </g>
        )}
        {item === 'star' && (
          <g>
            <path
              d="M32 7 L39.2 22.2 L56 24.4 L43.6 36.1 L46.8 52.8 L32 44.7 L17.2 52.8 L20.4 36.1 L8 24.4 L24.8 22.2 Z"
              fill="#FACC15"
              stroke="#CA8A04"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <circle cx="27" cy="28" r="2.2" fill="#FEF9C3" />
          </g>
        )}
        {item === 'fish' && (
          <g>
            <path d="M44 32 L57 20 L55 32 L57 44 Z" fill="#0EA5E9" stroke="#0369A1" strokeWidth="2.8" strokeLinejoin="round" />
            <ellipse cx="28" cy="32" rx="19" ry="13" fill="#38BDF8" stroke="#0369A1" strokeWidth="3" />
            <path d="M25 20 C27 12, 35 12, 36 21" fill="#0284C7" stroke="#0369A1" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="19" cy="29" r="3.8" fill="#FFFFFF" stroke="#0369A1" strokeWidth="2" />
            <circle cx="18" cy="29" r="1.8" fill="#0F172A" />
            <path d="M13 35 Q16 37 19 35" stroke="#0369A1" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          </g>
        )}
        {item === 'carrot' && (
          <g>
            <path d="M32 18 C27 10, 21 9, 20 13 C23 17, 27 19, 32 18Z" fill="#22C55E" stroke="#15803D" strokeWidth="2.3" strokeLinejoin="round" />
            <path d="M32 18 C32 8, 36 6, 39 9 C38 14, 35 17, 32 18Z" fill="#16A34A" stroke="#15803D" strokeWidth="2.3" strokeLinejoin="round" />
            <path d="M21 24 C21 18, 43 18, 43 24 L34 55 C33 58, 31 58, 30 55 Z" fill="#FB923C" stroke="#C2410C" strokeWidth="3" strokeLinejoin="round" />
            <path d="M25 30 L32 30 M30 39 L37 39 M27 47 L33 47" stroke="#C2410C" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        )}
        {item === 'butterfly' && (
          <g>
            <ellipse cx="20" cy="25" rx="12" ry="10" fill="#F472B6" stroke="#BE185D" strokeWidth="2.8" />
            <ellipse cx="44" cy="25" rx="12" ry="10" fill="#F472B6" stroke="#BE185D" strokeWidth="2.8" />
            <ellipse cx="22" cy="40" rx="9" ry="8" fill="#FBCFE8" stroke="#BE185D" strokeWidth="2.5" />
            <ellipse cx="42" cy="40" rx="9" ry="8" fill="#FBCFE8" stroke="#BE185D" strokeWidth="2.5" />
            <path d="M30 19 Q26 11 22 12 M34 19 Q38 11 42 12" stroke="#581C87" strokeWidth="2.4" strokeLinecap="round" fill="none" />
            <rect x="29" y="18" width="6" height="28" rx="3" fill="#581C87" />
          </g>
        )}
        {item === 'balloon' && (
          <g>
            <path d="M32 45 Q28 52 34 58" stroke="#64748B" strokeWidth="2.4" strokeLinecap="round" fill="none" />
            <polygon points="28,46 36,46 32,41" fill="#0284C7" />
            <ellipse cx="32" cy="25" rx="15" ry="18" fill="#38BDF8" stroke="#0369A1" strokeWidth="3" />
            <ellipse cx="26" cy="18" rx="3" ry="5.5" transform="rotate(-22 26 18)" fill="#E0F2FE" opacity="0.85" />
          </g>
        )}
        {item === 'candy' && (
          <g>
            <polygon points="9,23 22,32 9,41" fill="#F59E0B" stroke="#B45309" strokeWidth="2.6" strokeLinejoin="round" />
            <polygon points="55,23 42,32 55,41" fill="#F59E0B" stroke="#B45309" strokeWidth="2.6" strokeLinejoin="round" />
            <circle cx="32" cy="32" r="13" fill="#F43F5E" stroke="#BE123C" strokeWidth="3" />
            <path d="M24 27 Q32 22 40 27 M24 37 Q32 32 40 37" stroke="#FFE4E6" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          </g>
        )}
        {item === 'pencil' && (
          <g transform="rotate(-35 32 32)">
            <rect x="24" y="10" width="16" height="34" rx="2" fill="#FACC15" stroke="#A16207" strokeWidth="2.6" />
            <rect x="24" y="7" width="16" height="8" rx="2" fill="#F472B6" stroke="#BE185D" strokeWidth="2.4" />
            <polygon points="24,44 40,44 32,57" fill="#FDE68A" stroke="#A16207" strokeWidth="2.6" strokeLinejoin="round" />
            <polygon points="29,52 35,52 32,57" fill="#1E293B" />
          </g>
        )}
        {item === 'cookie' && (
          <g>
            <circle cx="32" cy="32" r="21" fill="#D97706" stroke="#92400E" strokeWidth="3" />
            <circle cx="32" cy="32" r="17" fill="#F59E0B" opacity="0.4" />
            <circle cx="24" cy="24" r="3" fill="#78350F" />
            <circle cx="38" cy="23" r="2.8" fill="#78350F" />
            <circle cx="26" cy="38" r="3.2" fill="#78350F" />
            <circle cx="40" cy="37" r="3" fill="#78350F" />
            <circle cx="33" cy="31" r="2.4" fill="#78350F" />
          </g>
        )}
      </svg>
      {crossed && (
        <svg viewBox="0 0 64 64" width={size} height={size} className="absolute inset-0 pointer-events-none">
          <path d="M12 12 L52 52 M52 12 L12 52" stroke="#E11D48" strokeWidth="5.5" strokeLinecap="round" />
        </svg>
      )}
    </div>
  );
}

export function ShapeSvg({
  shape,
  color,
  size = 64,
}: {
  shape: ShapeKind;
  color: ShapeColor;
  size?: number;
}) {
  const { fill, stroke } = COLOR_HEX_MAP[color];
  return (
    <svg viewBox="0 0 80 80" width={size} height={size} aria-hidden="true">
      {shape === 'circle' && <circle cx="40" cy="40" r="30" fill={fill} stroke={stroke} strokeWidth="5" />}
      {shape === 'square' && <rect x="12" y="12" width="56" height="56" rx="8" fill={fill} stroke={stroke} strokeWidth="5" />}
      {shape === 'rectangle' && <rect x="8" y="20" width="64" height="40" rx="8" fill={fill} stroke={stroke} strokeWidth="5" />}
      {shape === 'triangle' && (
        <polygon points="40,10 72,66 8,66" fill={fill} stroke={stroke} strokeWidth="5" strokeLinejoin="round" />
      )}
      {shape === 'diamond' && (
        <polygon points="40,8 70,40 40,72 10,40" fill={fill} stroke={stroke} strokeWidth="5" strokeLinejoin="round" />
      )}
      {shape === 'heart' && (
        <path
          d="M40 68 C22 54, 10 42, 10 27 C10 16, 19 10, 28 10 C34 10, 38 14, 40 18 C42 14, 46 10, 52 10 C61 10, 70 16, 70 27 C70 42, 58 54, 40 68Z"
          fill={fill}
          stroke={stroke}
          strokeWidth="5"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

export function ClockSvg({
  hour,
  minute,
  size = 176,
}: {
  hour: number;
  minute: number;
  size?: number;
}) {
  const hourAngle = ((hour % 12) + minute / 60) * 30;
  const minuteAngle = minute * 6;
  const numbers = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className="drop-shadow-sm">
      <circle cx="100" cy="100" r="90" fill="#FFFFFF" stroke="#0284C7" strokeWidth="10" />
      <circle cx="100" cy="100" r="82" fill="#F8FAFC" stroke="#E0F2FE" strokeWidth="2" />
      {numbers.map((num, idx) => {
        const angle = (idx * 30 - 90) * (Math.PI / 180);
        const x = 100 + Math.cos(angle) * 65;
        const y = 100 + Math.sin(angle) * 65;
        return (
          <text
            key={num}
            x={x}
            y={y + 6}
            textAnchor="middle"
            className="font-display font-bold fill-slate-700"
            fontSize="16"
          >
            {num}
          </text>
        );
      })}
      {/* Hour hand */}
      <line
        x1="100"
        y1="100"
        x2="100"
        y2="56"
        stroke="#0F172A"
        strokeWidth="7"
        strokeLinecap="round"
        transform={`rotate(${hourAngle} 100 100)`}
      />
      {/* Minute hand */}
      <line
        x1="100"
        y1="100"
        x2="100"
        y2="38"
        stroke="#EA580C"
        strokeWidth="4.5"
        strokeLinecap="round"
        transform={`rotate(${minuteAngle} 100 100)`}
      />
      <circle cx="100" cy="100" r="7" fill="#0284C7" />
      <circle cx="100" cy="100" r="3" fill="#FFFFFF" />
    </svg>
  );
}

export function RupiahCoin({ value }: { value: number }) {
  const isGold = value === 500 || value === 1000;
  return (
    <div
      className={`inline-flex flex-col items-center justify-center rounded-full border-4 shadow-sm select-none ${
        value === 1000
          ? 'w-22 h-22 bg-amber-300 border-amber-600 text-amber-950'
          : value === 500
          ? 'w-20 h-20 bg-yellow-300 border-yellow-600 text-yellow-950'
          : isGold
          ? 'w-18 h-18 bg-yellow-200 border-yellow-500 text-yellow-900'
          : 'w-18 h-18 bg-slate-200 border-slate-500 text-slate-800'
      }`}
    >
      <span className="text-[11px] font-bold leading-none">Rp</span>
      <span className="font-display font-bold text-lg leading-tight tabular-nums">
        {value.toLocaleString('id-ID')}
      </span>
    </div>
  );
}

export function Base10Visual({ tens, ones }: { tens: number; ones: number }) {
  return (
    <div className="flex flex-wrap items-end justify-center gap-6 py-2">
      {/* Puluhan (Tens Rods) */}
      <div className="flex flex-col items-center gap-2">
        <div className="flex items-end gap-2">
          {Array.from({ length: tens }).map((_, i) => (
            <div
              key={i}
              className="flex flex-col gap-[2px] p-1 bg-orange-100 border-2 border-orange-500 rounded-md"
              aria-label="1 batang puluhan"
            >
              {Array.from({ length: 10 }).map((__, j) => (
                <div key={j} className="w-5 h-2.5 bg-orange-500 rounded-[2px]" />
              ))}
            </div>
          ))}
        </div>
        <span className="text-xs font-bold text-orange-700 tabular-nums">
          {tens} puluhan ({tens * 10})
        </span>
      </div>

      {/* Satuan (Ones Cubes) */}
      <div className="flex flex-col items-center gap-2">
        <div className="grid grid-cols-3 gap-1.5 min-h-[40px] items-end">
          {Array.from({ length: ones }).map((_, i) => (
            <div
              key={i}
              className="w-5 h-5 bg-sky-500 border-2 border-sky-700 rounded-sm"
              aria-label="1 satuan"
            />
          ))}
        </div>
        <span className="text-xs font-bold text-sky-700 tabular-nums">
          {ones} satuan ({ones})
        </span>
      </div>
    </div>
  );
}

export function RulerCompareVisual({
  topLen,
  bottomLen,
  topLabel,
  bottomLabel,
}: {
  topLen: number;
  bottomLen: number;
  topLabel: string;
  bottomLabel: string;
}) {
  const maxUnit = 10;
  return (
    <div className="w-full max-w-md mx-auto bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
      {/* Top Bar */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
          <span>{topLabel}</span>
          <span className="tabular-nums text-rose-600">{topLen} cm</span>
        </div>
        <div className="h-6 bg-slate-100 rounded-md relative overflow-hidden">
          <div
            className="h-full bg-rose-500 border-r-4 border-amber-200 rounded-l-md"
            style={{ width: `${(topLen / maxUnit) * 100}%` }}
          />
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
          <span>{bottomLabel}</span>
          <span className="tabular-nums text-sky-600">{bottomLen} cm</span>
        </div>
        <div className="h-6 bg-slate-100 rounded-md relative overflow-hidden">
          <div
            className="h-full bg-sky-500 border-r-4 border-amber-200 rounded-l-md"
            style={{ width: `${(bottomLen / maxUnit) * 100}%` }}
          />
        </div>
      </div>

      {/* Ruler ticks */}
      <div className="pt-2 border-t-2 border-amber-500 bg-amber-50/70 rounded-b-lg px-1 pb-1">
        <div className="flex justify-between text-[11px] font-bold text-amber-900 tabular-nums">
          {Array.from({ length: maxUnit + 1 }).map((_, cm) => (
            <div key={cm} className="flex flex-col items-center">
              <div className="w-[2px] h-2 bg-amber-700 mb-0.5" />
              <span>{cm}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
