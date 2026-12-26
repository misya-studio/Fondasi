interface IqroArabicIconProps {
  className?: string;
}

/**
 * Custom Lucide-matched icon representing the Arabic letter "بَ" (Ba with fathah)
 * for Iqro / mengaji navigation and fallback slots.
 */
export function IqroArabicIcon({ className = 'w-5 h-5' }: IqroArabicIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {/* Fathah harakat */}
      <path d="M9.5 6.8l5-2.3" />
      {/* Arabic Ba bowl */}
      <path d="M19.5 9.5v2.3c0 2.5-2.1 4.2-7.5 4.2s-7.5-1.7-7.5-4.2v-.7" />
      {/* Nuqta (dot below) */}
      <circle cx="12" cy="19.8" r="1.45" fill="currentColor" stroke="none" />
    </svg>
  );
}
