import React from 'react';
import { HeartPulse, Gauge, History, Wrench, CircleDot, BatteryMedium } from 'lucide-react';
import { JobViewModel } from '@/lib/ui-types';
import { estimateOverallCondition, CONDITION_STYLES } from '@/lib/vehicle-condition';

interface VehicleHealthSummaryProps {
  job: JobViewModel;
}

function StatRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="text-brand-primary mt-0.5 shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="text-[10px] font-mono font-black text-brand-muted uppercase tracking-wider">{label}</p>
        <p className="text-sm font-bold text-brand-text leading-snug break-words">{value}</p>
      </div>
    </div>
  );
}

export default function VehicleHealthSummary({ job }: VehicleHealthSummaryProps) {
  const condition = estimateOverallCondition({
    mileage: job.mileage,
    previousVisits: job.previousVisits,
    tireCondition: job.tireCondition,
    brakeHistory: job.brakeHistory,
    batteryAge: job.batteryAge,
  });
  const style = CONDITION_STYLES[condition];

  const recentRepairs =
    job.previousRepairs.length > 0
      ? job.previousRepairs.slice(0, 2).join('; ') +
        (job.previousRepairs.length > 2 ? ` (+${job.previousRepairs.length - 2} more)` : '')
      : 'None on file';

  const recommendedAction = job.estimate?.repairWorthiness || 'Pending AI assessment - complete the estimate to see a recommendation.';

  return (
    <div className="bg-brand-surface rounded-xl border-2 border-brand-border shadow-md shadow-brand-muted/5 p-6.5 space-y-5">
      <div className="flex items-center gap-2.5 border-b border-brand-border pb-3.5">
        <div className="p-2 bg-brand-bg rounded-lg text-brand-primary border border-brand-border/80 shadow-inner">
          <HeartPulse className="w-4.5 h-4.5" />
        </div>
        <h3 className="text-lg font-serif font-black text-brand-text">Vehicle Health Summary</h3>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <StatRow icon={<Gauge className="w-4 h-4" />} label="Mileage" value={job.mileage ? `${job.mileage.toLocaleString()} mi` : 'Unknown'} />
        <StatRow icon={<History className="w-4 h-4" />} label="Previous Visits" value={job.previousVisits !== null ? String(job.previousVisits) : 'Unknown'} />
        <StatRow icon={<Wrench className="w-4 h-4" />} label="Recent Repairs" value={recentRepairs} />
        <StatRow icon={<Wrench className="w-4 h-4" />} label="Brake Service" value={job.brakeHistory || 'No record'} />
        <StatRow icon={<CircleDot className="w-4 h-4" />} label="Tire Condition" value={job.tireCondition || 'Unknown'} />
        <StatRow icon={<BatteryMedium className="w-4 h-4" />} label="Battery Age" value={job.batteryAge || 'Unknown'} />
      </div>

      <div
        className="rounded-xl border-2 p-4 space-y-2.5"
        style={{ backgroundColor: style.bg, borderColor: style.border }}
      >
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-mono font-black uppercase tracking-wider" style={{ color: style.text }}>
            Overall Condition
          </span>
          <span className="text-base font-black" style={{ color: style.text }}>{condition}</span>
        </div>
        <div className="pt-2.5 border-t" style={{ borderColor: style.border }}>
          <p className="text-[10px] font-mono font-black uppercase tracking-wider mb-1" style={{ color: style.text }}>
            Recommended Action
          </p>
          <p className="text-sm font-bold leading-relaxed" style={{ color: style.text }}>{recommendedAction}</p>
        </div>
      </div>
    </div>
  );
}
