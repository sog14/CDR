import React from 'react';

export default function StatCard({ icon: Icon, label, value, hint, accent = 'brand' }) {
  const accents = {
    brand: 'from-brand-500/15 to-brand-500/5 text-brand-600 dark:text-brand-300',
    amber: 'from-amber-400/20 to-amber-400/5 text-amber-600 dark:text-amber-300',
    green: 'from-emerald-400/20 to-emerald-400/5 text-emerald-600 dark:text-emerald-300',
    red:   'from-red-400/20 to-red-400/5 text-red-600 dark:text-red-300',
    gray:  'from-ink-300/40 to-ink-200/10 text-ink-600 dark:text-ink-300',
  };
  return (
    <div className="card overflow-hidden">
      <div className={`card-body relative bg-gradient-to-br ${accents[accent]}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider opacity-80">{label}</div>
          {Icon && <Icon size={16} className="opacity-70" />}
        </div>
        <div className="mt-1 text-2xl font-semibold tracking-tight text-ink-900 dark:text-ink-50">{value}</div>
        {hint && <div className="mt-0.5 text-[11px] text-ink-500 dark:text-ink-400">{hint}</div>}
      </div>
    </div>
  );
}
