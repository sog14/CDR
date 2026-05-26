import React from 'react';
import { Inbox } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function EmptyState({ title = 'No data yet', message = 'Import CDR files to start the analysis.', cta = true }) {
  return (
    <div className="card flex flex-col items-center justify-center gap-3 p-12 text-center">
      <Inbox size={36} className="text-ink-400" />
      <div className="text-base font-semibold">{title}</div>
      <div className="max-w-md text-sm text-ink-500">{message}</div>
      {cta && <Link to="/reports" className="btn-primary">Go to Import</Link>}
    </div>
  );
}
