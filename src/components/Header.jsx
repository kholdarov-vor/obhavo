import { CloudSun, MapPin, Search, X } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { searchLocations } from '../services/weatherService.js';

const QUICK_CITIES = ['Tashkent', 'Samarkand', 'London', 'New York', 'Tokyo', 'Dubai', 'Istanbul'];

export default function Header({ city, loading, unit, searchRevision, onUnitChange, onSearch, onSelectLocation, onLocate, onReset, locationLoading }) {
  const [now, setNow] = useState(() => new Date());
  const [searchText, setSearchText] = useState(city);
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(0);

  useEffect(() => {
    setSearchText(city);
  }, [city, searchRevision]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const query = searchText.trim();
    if (!suggestionsOpen || query.length < 2) {
      setSuggestions([]);
      setSuggestionsLoading(false);
      return undefined;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSuggestionsLoading(true);
      try {
        const places = await searchLocations(query, controller.signal);
        setSuggestions(places);
        setActiveSuggestion(0);
      } catch (error) {
        if (error.name !== 'AbortError') setSuggestions([]);
      } finally {
        if (!controller.signal.aborted) setSuggestionsLoading(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchText, suggestionsOpen]);

  const dateLabel = new Intl.DateTimeFormat('en', {
    weekday: 'long', month: 'long', day: 'numeric',
  }).format(now);
  const timeLabel = new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(now);

  function chooseLocation(place) {
    setSearchText(place.name);
    setSuggestionsOpen(false);
    setSuggestions([]);
    onSelectLocation(place);
  }

  function submitSearch(event) {
    event.preventDefault();
    if (suggestions.length) {
      chooseLocation(suggestions[Math.max(activeSuggestion, 0)]);
      return;
    }
    setSuggestionsOpen(false);
    onSearch(searchText);
  }

  function handleSearchKeyDown(event) {
    if (event.key === 'ArrowDown' && suggestions.length) {
      event.preventDefault();
      setActiveSuggestion((index) => (index + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp' && suggestions.length) {
      event.preventDefault();
      setActiveSuggestion((index) => (index - 1 + suggestions.length) % suggestions.length);
    } else if (event.key === 'Escape') {
      setSuggestionsOpen(false);
    }
  }

  return (
    <header className="topbar">
      <a className="brand" href="#top" onClick={(event) => { event.preventDefault(); setSearchText(city); onReset(); }} aria-label="Weatherly home">
        <span className="brand-mark"><CloudSun size={22} strokeWidth={2.2} /></span>
        <span>weatherly<span className="brand-period">.</span></span>
      </a>
      <div className="header-date"><span className="live-dot" />{dateLabel}<span className="header-time">{timeLabel}</span></div>
      <div className="header-actions">
        <div className="search-wrap" onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setSuggestionsOpen(false);
        }}>
          <form className="search-form" onSubmit={submitSearch}>
            <Search size={17} aria-hidden="true" />
            <input
              name="city"
              type="search"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={suggestionsOpen && suggestions.length > 0}
              aria-controls="city-suggestions"
              aria-label="Search a city"
              placeholder="Search a city..."
              value={searchText}
              onFocus={() => setSuggestionsOpen(true)}
              onChange={(event) => {
                setSearchText(event.target.value);
                setSuggestions([]);
                setActiveSuggestion(0);
                setSuggestionsOpen(true);
              }}
              onKeyDown={handleSearchKeyDown}
            />
            {searchText && <button type="button" className="clear-search" aria-label="Clear search" onClick={() => { setSearchText(''); setSuggestionsOpen(false); }}><X size={15} /></button>}
            <button type="submit" className="search-submit" aria-label="Search" title="Search">
              {loading ? <span className="button-spinner" /> : <Search size={17} />}
            </button>
          </form>
          {suggestionsOpen && searchText.trim().length >= 2 && (suggestionsLoading || suggestions.length > 0) && (
            <div className="city-suggestions" id="city-suggestions" role="listbox" aria-label="Matching cities">
              {suggestionsLoading && suggestions.length === 0 && <div className="suggestion-message">Searching worldwide...</div>}
              {suggestions.map((place, index) => (
                <button
                  type="button"
                  role="option"
                  aria-selected={index === activeSuggestion}
                  className={`city-suggestion${index === activeSuggestion ? ' active' : ''}`}
                  key={`${place.lat}-${place.lon}-${place.country}`}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActiveSuggestion(index)}
                  onClick={() => chooseLocation(place)}
                >
                  <span className="suggestion-name">{place.name}</span>
                  <span className="suggestion-region">{[place.state, place.country].filter(Boolean).join(', ')}</span>
                </button>
              ))}
            </div>
          )}
        </div>
        <button className="icon-button location-button" type="button" onClick={onLocate} disabled={locationLoading} aria-label="Use My Location" title="Use My Location">
          {locationLoading ? <span className="button-spinner" /> : <MapPin size={17} />}
          <span className="location-label">Use My Location</span>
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