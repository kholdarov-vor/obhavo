import { ChevronRight, CloudSun } from 'lucide-react';
import React from 'react';
import { formatForecastDate, formatTemperature } from '../services/weatherService.js';

export default function WeeklyForecast({ weather, unit }) {
  const days = weather?.forecast.daily || [];
  const high = days.length ? Math.max(...days.map((day) => day.maxC)) : 0;
  const low = days.length ? Math.min(...days.map((day) => day.minC)) : 0;
  const span = Math.max(high - low, 1);

  return (
    <section className="weekly-section glass-panel" aria-labelledby="weekly-title">
      <div className="section-heading forecast-heading"><div><p className="eyebrow">PLAN AHEAD</p><h2 id="weekly-title">7-day forecast</h2></div><span className="week-badge">{weather?.forecast.dailyComplete ? '7 DAYS' : `${days.length} DAYS`} <ChevronRight size={13} /></span></div>
      {days.length ? (
        <div className="weekly-list">
          {days.map((day, index) => {
            const start = ((day.minC - low) / span) * 100;
            const width = Math.max(((day.maxC - day.minC) / span) * 100, 5);
            return (
              <article className={`week-row${index === 0 ? ' today-row' : ''}`} key={day.date}>
                <span className="week-day">{index === 0 ? 'Today' : formatForecastDate(day.date)}</span>
                <img className="week-icon" src={day.icon} alt={day.conditionText} loading="lazy" />
                <span className="week-condition" title={day.conditionText}>{day.conditionText}</span>
                <div className="temp-range"><span className="temp-low">{formatTemperature(day.minC, unit)}</span><span className="temp-track"><i style={{ left: `${start}%`, width: `${width}%` }} /></span><strong>{formatTemperature(day.maxC, unit)}</strong></div>
                <span className="week-rain">{Math.round(day.precipChance)}% <i /></span>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="weekly-empty"><CloudSun size={22} /><span>Forecast details will appear here once a city is loaded.</span></div>
      )}
      {days.length > 0 && <p className="forecast-footnote">Precipitation chance <i /> · daily low and high</p>}
    </section>
  );
}