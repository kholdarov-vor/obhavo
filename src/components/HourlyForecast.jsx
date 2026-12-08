import { ChevronLeft, ChevronRight, Clock3 } from 'lucide-react';
import React, { useRef } from 'react';
import { formatTemperature } from '../services/weatherService.js';

function formatHour(hour) {
  const date = new Date(`${hour.localDate}T${hour.localTime}:00Z`);
  return new Intl.DateTimeFormat('en', { hour: 'numeric', timeZone: 'UTC' }).format(date);
}

export default function HourlyForecast({ weather, unit }) {
  const scrollRef = useRef(null);
  const hours = weather?.forecast.hourly.slice(0, 24) || [];

  function scrollBy(direction) {
    scrollRef.current?.scrollBy({ left: direction * 300, behavior: 'smooth' });
  }

  return (
    <section className="forecast-section panel" aria-labelledby="hourly-title">
      <div className="section-heading forecast-heading"><div><p className="eyebrow">THE NEXT 24 HOURS</p><h2 id="hourly-title">Hourly forecast</h2></div><div className="forecast-actions"><span className="section-aside"><Clock3 size={14} /> Local time</span><button type="button" onClick={() => scrollBy(-1)} aria-label="Scroll forecast left"><ChevronLeft size={17} /></button><button type="button" onClick={() => scrollBy(1)} aria-label="Scroll forecast right"><ChevronRight size={17} /></button></div></div>
      {hours.length ? (
        <div className="hourly-scroll" role="list" aria-label="Hourly forecast" ref={scrollRef}>
          {hours.map((hour, index) => (
            <article className={`hour-card${index === 0 ? ' current-hour' : ''}`} role="listitem" key={`${hour.localDate}-${hour.localTime}`}>
              <span className="hour-time">{index === 0 ? 'Now' : formatHour(hour)}</span>
              <img src={hour.icon} alt={hour.conditionText} className="hour-icon" loading="lazy" />
              <strong>{formatTemperature(hour.tempC, unit)}</strong>
              <span className="hour-rain">{hour.precipChance}% <i /></span>
            </article>
          ))}
          <span className="scroll-hint" aria-hidden="true"><ChevronRight size={17} /></span>
        </div>
      ) : <p className="empty-forecast">Hourly conditions will appear when weather data is available.</p>}
    </section>
  );
}