import { CloudSun, MapPin, Search, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';

const QUICK_CITIES = ['Tashkent', 'London', 'New York', 'Tokyo', 'Dubai'];

export default function Header({ city, loading, unit, searchRevision, onUnitChange, onSearch, onLocate, onReset, locationLoading }) {
  const [now, setNow] = useState(() => new Date());
  const [searchText, setSearchText] = useState(city);

  useEffect(() => {
    setSearchText(city);
  }, [city, searchRevision]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const dateLabel = new Intl.DateTimeFormat('en', {
    weekday: 'long', month: 'long', day: 'numeric',
  }).format(now);
  const timeLabel = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(now);

  return (
    <header className="topbar">
      <a className="brand" href="#top" onClick={(event) => { event.preventDefault(); setSearchText(city); onReset(); }} aria-label="Weatherly home">
        <span className="brand-mark"><CloudSun size={22} strokeWidth={2.2} /></span>
        <span>weatherly<span className="brand-period">.</span></span>
      </a>
      <div className="header-date"><span className="live-dot" />{dateLabel}<span className="header-time">{timeLabel}</span></div>
      <div className="header-actions">
        <form className="search-form" onSubmit={(event) => {
          event.preventDefault();
          onSearch(searchText);
        }}>
          <Search size={17} aria-hidden="true" />
          <input name="city" type="search" placeholder="Search a city..." aria-label="Search a city" value={searchText} onChange={(event) => setSearchText(event.target.value)} />
          {searchText && <button type="button" className="clear-search" aria-label="Clear search" onClick={() => setSearchText('')}><X size={15} /></button>}
          <button type="submit" className="search-submit" aria-label="Search" title="Search">
            {loading ? <span className="button-spinner" /> : <Search size={17} />}
          </button>
        </form>
        <button className="icon-button location-button" type="button" onClick={onLocate} disabled={locationLoading} aria-label="Use my location" title="Use my location">
          {locationLoading ? <span className="button-spinner" /> : <MapPin size={18} />}
        </button>
        <div className="unit-toggle" role="group" aria-label="Temperature units">
          <button type="button" aria-pressed={unit === 'C'} className={unit === 'C' ? 'selected' : ''} onClick={() => onUnitChange('C')}>°C</button>
          <button type="button" aria-pressed={unit === 'F'} className={unit === 'F' ? 'selected' : ''} onClick={() => onUnitChange('F')}>°F</button>
        </div>
      </div>
      <nav className="quick-cities" aria-label="Quick city search">
        <span>Quick search</span>
        {QUICK_CITIES.map((place) => (
          <button key={place} type="button" className={city?.toLowerCase() === place.toLowerCase() ? 'quick-city active' : 'quick-city'} onClick={() => { setSearchText(place); onSearch(place); }}>
            {place}
          </button>
        ))}
      </nav>
    </header>
  );
}