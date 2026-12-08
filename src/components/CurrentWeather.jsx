import { ArrowDown, ArrowUp, CloudSun, Wind } from 'lucide-react';
import React from 'react';
import { formatTemperature, formatWind } from '../services/weatherService.js';

function localDateTime(weather) {
  const date = new Date((weather.current.observedAt + weather.current.timezoneOffset) * 1000);
  return new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(date);
}

export default function CurrentWeather({ weather, loading, unit }) {
  if (!weather) {
    return (
      <section className="hero-panel panel hero-empty" aria-label="Current weather">
        <div className="hero-empty-icon">{loading ? <span className="large-spinner" /> : <CloudSun size={40} />}</div>
        <div>
          <p className="eyebrow">CURRENT CONDITIONS</p>
          <h1>{loading ? 'Finding your forecast' : 'Weather is waiting'}</h1>
          <p className="hero-empty-copy">{loading ? 'Getting the latest conditions for your location.' : 'Search for a city to see current conditions and the forecast.'}</p>
        </div>
      </section>
    );
  }

  const current = weather.current;
  const today = weather.forecast.daily[0];

  return (
    <section className="hero-panel panel" aria-label="Current weather">
      <div className="hero-copy">
        <p className="eyebrow"><span className="live-dot" /> LIVE CONDITIONS</p>
        <h1>{weather.location.name}<span className="location-country">{weather.location.country}</span></h1>
        <p className="condition-line">{current.conditionText} · {current.description}</p>
        <div className="hero-temperature"><span>{formatTemperature(current.tempC, unit)}</span><span className="temperature-unit">{unit}</span></div>
        <p className="feels-like">Feels like <strong>{formatTemperature(current.feelsLikeC, unit)}</strong></p>
        <div className="hero-range">
          <span><ArrowUp size={15} /> {formatTemperature(today?.maxC, unit)}</span>
          <span><ArrowDown size={15} /> {formatTemperature(today?.minC, unit)}</span>
          <span className="range-divider" />
          <span><Wind size={15} /> {formatWind(current.windKph, unit)}</span>
        </div>
      </div>
      <div className="hero-art" aria-hidden="true">
        <div className="sun-halo" />
        {current.icon
          ? <img className="hero-weather-icon" src={current.icon} alt={current.conditionText} />
          : <CloudSun className="hero-weather-fallback" />}
        <span className="hero-art-label">{current.isDay ? 'DAYTIME' : 'TONIGHT'}</span>
      </div>
      <div className="hero-footnote">{localDateTime(weather)} local time</div>
    </section>
  );
}