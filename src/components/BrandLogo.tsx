import { APP_IMAGES } from '../data/assets';
import { withBase } from '../utils/basePath';

const RAINBOW_LETTER_COLORS = [
  '#E15B4F', // coral red
  '#24838A', // deep teal
  '#F2B93B', // sunny yellow
  '#70B56E', // meadow green
  '#4D9AC4', // sky blue
  '#E97E4B', // warm orange
  '#24838A', // deep teal
  '#2F8F9D', // lagoon teal
  '#EBAE34', // amber gold
  '#E15B4F', // coral red
  '#24838A', // deep teal
  '#F2B93B', // sunny yellow
  '#70B56E', // meadow green
];

function RainbowWordmark({ label, className = '' }: { label: string; className?: string }) {
  let colorIdx = 0;
  return (
    <span
      className={`font-display font-bold tracking-[0.04em] leading-none uppercase inline-flex items-center ${className}`}
      aria-label={label}
    >
      {Array.from(label).map((ch, idx) => {
        if (ch === ' ') {
          return (
            <span key={`space-${idx}`} className="w-[0.3em] inline-block" aria-hidden="true">
              {' '}
            </span>
          );
        }
        const color = RAINBOW_LETTER_COLORS[colorIdx % RAINBOW_LETTER_COLORS.length];
        colorIdx += 1;
        return (
          <span
            key={`${ch}-${idx}`}
            style={{ color }}
            className="inline-block"
            aria-hidden="true"
          >
            {ch}
          </span>
        );
      })}
    </span>
  );
}

interface BrandLogoProps {
  /** Compact inline layout for headers/sidebars, or stacked emblem for login/splash screens. */
  variant?: 'inline' | 'stacked';
  /** Controls icon & text sizing. */
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  showTagline?: boolean;
  /** Renders playful multi-colored uppercase letters matching Rintik Fondasi style. */
  colorful?: boolean;
  /** Shows the circular yellow-ringed red panda mascot badge alongside the wordmark. */
  showMascot?: boolean;
  className?: string;
}

export function BrandLogo({
  variant = 'inline',
  size = 'md',
  label = 'Rintik Lab',
  showTagline = false,
  colorful = false,
  showMascot = false,
  className = '',
}: BrandLogoProps) {
  const mascotSrc = APP_IMAGES.taroCheer;

  if (variant === 'stacked') {
    const imgSize =
      size === 'lg' ? 'w-16 h-16' : size === 'sm' ? 'w-11 h-11' : 'w-14 h-14';
    const mascotSize =
      size === 'lg' ? 'w-16 h-16' : size === 'sm' ? 'w-11 h-11' : 'w-14 h-14';
    const textSize =
      size === 'lg'
        ? 'text-2xl sm:text-3xl'
        : size === 'sm'
        ? 'text-base'
        : 'text-xl';

    return (
      <div className={`flex flex-col items-center text-center gap-2 ${className}`}>
        <div className="flex items-center justify-center gap-2.5">
          <img
            src={withBase('rintik-logo-mark.png')}
            alt={`Logo ${label}`}
            className={`${imgSize} object-contain select-none`}
          />
          {showMascot && (
            <span
              className={`${mascotSize} rounded-full bg-white border-2 border-[#FDE047] shadow-xs p-0.5 inline-flex items-center justify-center overflow-hidden shrink-0`}
            >
              <img
                src={mascotSrc}
                alt="Maskot panda merah Rintik Fondasi"
                className="w-full h-full object-contain select-none"
              />
            </span>
          )}
        </div>
        <div className="leading-tight">
          {colorful ? (
            <RainbowWordmark label={label} className={textSize} />
          ) : (
            <div className={`font-display font-bold tracking-tight text-[#0B2B4C] ${textSize}`}>
              {label}
            </div>
          )}
          {showTagline && (
            <div className="text-xs font-semibold text-slate-500 mt-1">
              Bagian dari Rintik : Lab
            </div>
          )}
        </div>
      </div>
    );
  }

  const imgSize =
    size === 'lg' ? 'w-10 h-10' : size === 'sm' ? 'w-6 h-6 sm:w-7 sm:h-7' : 'w-9 h-9';
  const mascotSize =
    size === 'lg'
      ? 'w-10 h-10'
      : size === 'sm'
      ? 'w-6 h-6 sm:w-7 sm:h-7'
      : 'w-8 h-8 sm:w-10 sm:h-10';
  const textSize =
    size === 'lg'
      ? 'text-xl sm:text-2xl'
      : size === 'sm'
      ? 'text-[11px] sm:text-base tracking-[0.02em] sm:tracking-[0.04em]'
      : 'text-[15px] sm:text-xl';

  return (
    <span className={`inline-flex items-center gap-1 sm:gap-2 whitespace-nowrap shrink-0 ${className}`}>
      <img
        src={withBase('rintik-logo-mark.png')}
        alt=""
        aria-hidden="true"
        className={`${imgSize} object-contain shrink-0 select-none`}
      />
      {colorful ? (
        <RainbowWordmark label={label} className={textSize} />
      ) : (
        <span className={`font-display font-bold tracking-tight text-[#0B2B4C] ${textSize}`}>
          {label}
        </span>
      )}
      {showMascot && (
        <span
          className={`${mascotSize} rounded-full bg-white border-2 border-[#FDE047] shadow-xs p-0.5 inline-flex items-center justify-center overflow-hidden shrink-0`}
        >
          <img
            src={mascotSrc}
            alt="Maskot panda merah Rintik Fondasi"
            className="w-full h-full object-contain select-none"
          />
        </span>
      )}
    </span>
  );
}
