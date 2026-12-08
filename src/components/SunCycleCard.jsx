import React from 'react';
import { Moon, Sunrise, Sunset } from 'lucide-react';

function formatDaylight(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—';
  const totalMinutes = Math.round(seconds / 60);
  return `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`;
}

export default function SunCycleCard({ weather }) {
  const current = weather?.current;
  const daylight = current ? current.sunsetAt - current.sunriseAt : 0;
  const progress = daylight > 0
    ? Math.max(0, Math.min(100, ((current.observedAt - current.sunriseAt) / daylight) * 100))
    : 0;
  const angle = Math.PI * (1 - progress / 100);
  const markerX = 110 + 96 * Math.cos(angle);
  const markerY = 101 - 78 * Math.sin(angle);

  return (
    <section className="sun-cycle glass-panel" aria-labelledby="sun-cycle-title">
      <div className="section-heading">
        <div><p className="eyebrow">DAYLIGHT</p><h2 id="sun-cycle-title">Sun cycle</h2></div>
        <Moon size={18} className="sun-cycle-moon" />
      </div>
      <div className="sun-arc" role="img" aria-label={`${Math.round(progress)} percent through daylight`}>
        <svg viewBox="0 0 220 118" aria-hidden="true">
          <path className="sun-arc-track" d="M 14 101 A 96 78 0 0 1 206 101" pathLength="100" />
          <path className="sun-arc-fill" d="M 14 101 A 96 78 0 0 1 206 101" pathLength="100" strokeDasharray={`${progress} 100`} />
          <circle className="sun-arc-marker" cx={markerX} cy={markerY} r="5" />
        </svg>
      </div>
      <div className="sun-cycle-times">
        <div><span><Sunrise size={14} /> Sunrise</span><strong>{current?.sunrise || '—'}</strong></div>
        <div className="daylight-total"><span>Daylight</span><strong>{formatDaylight(daylight)}</strong></div>
        <div><span><Sunset size={14} /> Sunset</span><strong>{current?.sunset || '—'}</strong></div>
      </div>
    </section>
  );
}