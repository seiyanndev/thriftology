import { ArrowUpRight, type LucideIcon } from "lucide-react";

export function MetricCard({
  label,
  value,
  change,
  changeLabel,
  icon: Icon,
  tone,
}: {
  label: string;
  value: string;
  change: string;
  changeLabel: string;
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
        <span className="metric-change"><ArrowUpRight size={14} />{change}</span>
        <span>{changeLabel}</span>
      </div>
    </article>
  );
}
