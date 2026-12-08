import { Clock3, Eye, Gauge, Sun, Wind, Droplets } from 'lucide-react';
import React from 'react';
import { formatVisibility, formatWind } from '../services/weatherService.js';

const DETAILS = [
  { key: 'humidity', label: 'Humidity', icon: Droplets, value: (current) => `${current.humidity}%`, note: 'Relative humidity' },
  { key: 'wind', label: 'Wind speed', icon: Wind, value: (current, unit) => formatWind(current.windKph, unit), note: (current) => `${current.windDirection} · direction` },
  { key: 'uv', label: 'UV index', icon: Sun, value: (current) => current.uvIndex == null ? '—' : Number(current.uvIndex).toFixed(1), note: (current) => current.uvIndex == null ? 'Not available' : current.uvIndex <= 2 ? 'Low' : current.uvIndex <= 5 ? 'Moderate' : current.uvIndex <= 7 ? 'High' : 'Very high' },
  { key: 'visibility', label: 'Visibility', icon: Eye, value: (current, unit) => formatVisibility(current.visibilityKm, unit), note: 'Viewing distance' },
  { key: 'pressure', label: 'Pressure', icon: Gauge, value: (current) => `${Math.round(current.pressureHpa)} hPa`, note: 'Atmospheric pressure' },
];

function DetailCard({ detail, current, unit }) {
  const Icon = detail.icon;
  return (
    <article className="detail-card panel">
      <div className="detail-top"><span className={`detail-icon detail-${detail.key}`}><Icon size={17} /></span><span className="detail-label">{detail.label}</span></div>
      <div className="detail-value">{current ? detail.value(current, unit) : '—'}</div>
      <p className="detail-note">{current ? (typeof detail.note === 'function' ? detail.note(current) : detail.note) : 'Awaiting conditions'}</p>
      {detail.key === 'uv' && current?.uvIndex != null && <span className={`metric-status uv-${current.uvIndex <= 2 ? 'low' : current.uvIndex <= 5 ? 'moderate' : current.uvIndex <= 7 ? 'high' : 'extreme'}`}>{detail.note(current)}</span>}
    </article>
  );
}

export default function WeatherDetails({ weather, unit }) {
  const current = weather?.current;
  return (
    <section className="details-section" aria-labelledby="details-title">
      <div className="section-heading"><div><p className="eyebrow">AT A GLANCE</p><h2 id="details-title">Weather details</h2></div><span className="section-aside"><Clock3 size={14} /> Live conditions</span></div>
      <div className="details-grid">
        {DETAILS.map((detail) => <DetailCard key={detail.key} detail={detail} current={current} unit={unit} />)}
      </div>
    </section>
  );
}