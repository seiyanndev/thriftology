import type { LucideIcon } from "lucide-react";

export function MetricCard({
  label,
  value,
  note,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  /** A short line of context under the value. */
  note: string;
  icon: LucideIcon;
  tone: string;
}) {
  return (
    <article className="metric-card">
      <div className="metric-top">
        <span>{label}</span>
        <div className={`metric-icon ${tone}`}><Icon size={17} strokeWidth={1.9} /></div>
      </div>
      <strong className="metric-value">{value}</strong>
      <div className="metric-foot">
        <span>{note}</span>
      </div>
    </article>
  );
}
