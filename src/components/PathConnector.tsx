interface PathConnectorProps {
  fromOffset: number;
  toOffset: number;
  status: 'done' | 'active' | 'locked';
  accentColor?: string;
  height?: number;
}

export function PathConnector({
  fromOffset,
  toOffset,
  status,
  accentColor = '#F59E0B',
  height = 58,
}: PathConnectorProps) {
  const width = 360;
  const center = width / 2;
  const startX = center + fromOffset;
  const endX = center + toOffset;
  const midY1 = Math.round(height * 0.52);
  const midY2 = Math.round(height * 0.48);

  const strokeColor =
    status === 'done'
      ? accentColor
      : status === 'active'
      ? '#64748B'
      : '#CBD5E1';

  const d = `M ${startX} 2 C ${startX} ${midY1}, ${endX} ${midY2}, ${endX} ${height - 2}`;

  return (
    <div
      className="relative w-full max-w-full flex justify-center pointer-events-none select-none overflow-hidden"
      style={{ height }}
      aria-hidden="true"
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="shrink-0 overflow-visible"
        fill="none"
      >
        <path
          d={d}
          stroke={strokeColor}
          strokeWidth={status === 'done' ? 4 : 3.5}
          strokeDasharray="7 8"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
