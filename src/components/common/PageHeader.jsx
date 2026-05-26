import React from 'react';

export default function PageHeader({ icon: Icon, title, description, actions }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        {Icon && (
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-brand-100 text-brand-700
                          dark:bg-brand-900/50 dark:text-brand-200">
            <Icon size={18} />
          </div>
        )}
        <div>
          <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
          {description && <p className="text-sm text-ink-500 dark:text-ink-400">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
