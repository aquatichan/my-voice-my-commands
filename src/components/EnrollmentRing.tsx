type EnrollmentRingProps = {
  /** One flag per available take, in take order. */
  flags: boolean[];
  /** Accessible label, for example "3 of 4 demo takes enrolled". */
  label: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
};

const RING_RADIUS = 29;
const CENTER = 44;
const CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

/**
 * Enrollment ring: an arc that fills with enrolled takes and one tick per take.
 * Meaning is carried by the center count, the tick fill, and the accessible label.
 */
export function EnrollmentRing({ flags, label, size = 'md', className }: EnrollmentRingProps) {
  const total = flags.length;
  const enrolled = flags.filter(Boolean).length;
  const ratio = total > 0 ? enrolled / total : 0;
  const ticks = flags.map((on, index) => {
    const angle = ((-90 + (360 / Math.max(1, total)) * index) * Math.PI) / 180;
    return {
      on,
      x: CENTER + (RING_RADIUS + 10) * Math.cos(angle),
      y: CENTER + (RING_RADIUS + 10) * Math.sin(angle),
    };
  });
  return (
    <svg
      className={`ring ring-${size}${className ? ` ${className}` : ''}`}
      viewBox="0 0 88 88"
      role="img"
      aria-label={label}
      focusable="false"
    >
      <circle className="ring-track" cx={CENTER} cy={CENTER} r={RING_RADIUS} fill="none" strokeWidth="5" />
      <circle
        className="ring-arc"
        cx={CENTER}
        cy={CENTER}
        r={RING_RADIUS}
        fill="none"
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={`${CIRCUMFERENCE * ratio} ${CIRCUMFERENCE}`}
        transform={`rotate(-90 ${CENTER} ${CENTER})`}
      />
      {ticks.map((tick, index) => (
        <circle
          key={index}
          className={`ring-tick${tick.on ? ' is-on' : ''}`}
          cx={tick.x}
          cy={tick.y}
          r="3.4"
        />
      ))}
      <text className="ring-count" x={CENTER} y={CENTER + 1} textAnchor="middle" dominantBaseline="middle">
        {enrolled}
      </text>
    </svg>
  );
}
