import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

export default function ErrorBanner({ message, notice, onRetry, onReset }) {
  if (!message && !notice) return null;
  return (
    <div className={`status-banner${message ? ' status-error' : ' status-notice'}`} role={message ? 'alert' : 'status'}>
      {message ? <AlertCircle size={18} /> : <span className="status-info-dot">i</span>}
      <span>{message || notice}</span>
      {message && <div className="status-actions"><button type="button" onClick={onRetry} aria-label="Retry weather request" title="Retry"><RefreshCw size={15} /> <span>Retry</span></button><button type="button" onClick={onReset}>Reset to default</button></div>}
    </div>
  );
}