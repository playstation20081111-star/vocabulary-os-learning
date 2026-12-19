interface GoalRingProps {
  percent: number;
  done?: boolean;
  size?: number;
  label?: string;
}

export function GoalRing({ percent, done = false, size = 92, label }: GoalRingProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="lg-goal-ring-wrap"
      style={{ width: size, height: size }}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <svg viewBox="0 0 92 92" aria-hidden="true">
        <circle className="lg-ring-track" cx="46" cy="46" r={radius} />
        <circle
          className={`lg-ring-fill ${done ? 'done' : ''}`}
          cx="46"
          cy="46"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="lg-ring-value">{clamped}%</span>
    </div>
  );
}
