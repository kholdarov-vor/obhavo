import React from 'react';

export default function LoadingSkeleton() {
  return (
    <div className="dashboard-grid skeleton-grid" aria-label="Loading weather forecast" aria-busy="true">
      <div className="primary-column">
        <div className="skeleton hero-skeleton glass-panel"><span className="shimmer skeleton-label" /><span className="shimmer skeleton-title" /><span className="shimmer skeleton-temp" /><span className="shimmer skeleton-copy" /></div>
        <section className="skeleton-section"><span className="shimmer skeleton-heading" /><div className="skeleton-metrics">{Array.from({ length: 5 }, (_, index) => <span key={index} className="shimmer skeleton-metric" />)}</div></section>
        <div className="skeleton forecast-skeleton glass-panel"><span className="shimmer skeleton-heading" /><div className="skeleton-hours">{Array.from({ length: 8 }, (_, index) => <span key={index} className="shimmer skeleton-hour" />)}</div></div>
      </div>
      <aside className="secondary-column"><div className="skeleton week-skeleton glass-panel"><span className="shimmer skeleton-heading" />{Array.from({ length: 7 }, (_, index) => <span key={index} className="shimmer skeleton-day" />)}</div><div className="skeleton sun-skeleton glass-panel"><span className="shimmer skeleton-heading" /><span className="shimmer skeleton-sun" /></div></aside>
    </div>
  );
}