'use client';

import React from 'react';
import { LucideIcon } from 'lucide-react';
import { motion } from 'motion/react';

interface MetricCardProps {
  id: string;
  title: string;
  value: string | number;
  icon: LucideIcon;
  change: string;
  isPositive: boolean;
  subtext: string;
  iconColorClass?: string;
  iconBgClass?: string;
}

export default function MetricCard({
  id,
  title,
  value,
  icon: Icon,
  change,
  isPositive,
  subtext,
  iconColorClass = 'text-brand-primary',
  iconBgClass = 'bg-brand-bg border border-brand-border'
}: MetricCardProps) {
  return (
    <motion.div
      id={id}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
      className="bg-brand-surface rounded border border-brand-border p-5 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-xs font-bold text-brand-muted uppercase tracking-wider font-mono">
            {title}
          </p>
          <p className="text-2xl font-serif font-extrabold text-brand-text tracking-tight">
            {value}
          </p>
        </div>
        <div className={`p-2.5 rounded ${iconBgClass} ${iconColorClass} flex items-center justify-center`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="flex items-center gap-2 mt-4 pt-3 border-t border-brand-border/60 text-xs">
        <span className={`font-bold font-mono px-1.5 py-0.5 rounded ${
          isPositive
            ? 'text-brand-success bg-brand-success/10 border border-brand-success/20'
            : 'text-brand-warning bg-brand-warning/10 border border-brand-warning/20'
        }`}>
          {change}
        </span>
        <span className="text-brand-muted font-medium">{subtext}</span>
      </div>
    </motion.div>
  );
}
