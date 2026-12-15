import type React from 'react';

interface StatTileProps {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
}

export function StatTile({ label, value, hint, icon }: StatTileProps) {
  return (
    <div className="stat-tile">
      <div className="row-between">
        <span className="stat-label">{label}</span>
        {icon ? <span className="muted">{icon}</span> : null}
      </div>
      <div className="stat-value">{value}</div>
      {hint ? <div className="muted">{hint}</div> : null}
    </div>
  );
}
