import React, { useEffect, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import CurrentWeather from './components/CurrentWeather.jsx';
import WeatherDetails from './components/WeatherDetails.jsx';
import HourlyForecast from './components/HourlyForecast.jsx';
import WeeklyForecast from './components/WeeklyForecast.jsx';
import SunCycleCard from './components/SunCycleCard.jsx';
import LoadingSkeleton from './components/LoadingSkeleton.jsx';
import ErrorBanner from './components/ErrorBanner.jsx';
import { fetchWeather, reverseGeocode } from './services/weatherService.js';

const DEFAULT_CITY = 'Tashkent';

export default function App() {
  const [weather, setWeather] = useState(null);
  const [city, setCity] = useState(DEFAULT_CITY);
  const [unit, setUnit] = useState('C');
  const [loading, setLoading] = useState(true);
  const [locationLoading, setLocationLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [searchRevision, setSearchRevision] = useState(0);
  const requestId = useRef(0);
  const controller = useRef(null);

  async function searchCity(value) {
    const query = typeof value === 'string' ? value.trim() : value;
    if (!query || (typeof query === 'object' && (!Number.isFinite(query.lat) || !Number.isFinite(query.lon)))) {
      setNotice('Enter a city name to search.');
      setError('');
      return;
    }
    controller.current?.abort();
    controller.current = new AbortController();
    const currentRequest = ++requestId.current;
    setNotice('');
    setError('');
    setLoading(true);
    try {
      const result = await fetchWeather(query, controller.current.signal);
      if (currentRequest !== requestId.current) return;
      setWeather(result);
      setCity(result.location.name);
    } catch (requestError) {
      if (requestError.name !== 'AbortError' && currentRequest === requestId.current) setError(requestError.message);
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
        setLocationLoading(false);
      }
    }
  }

  function resetToDefault() {
    setCity(DEFAULT_CITY);
    setSearchRevision((revision) => revision + 1);
    searchCity(DEFAULT_CITY);
  }

  function useMyLocation() {
    setNotice('');
    if (!navigator.geolocation) {
      setError('Location access is not available in this browser. Search for a city instead.');
      return;
    }
    setLocationLoading(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const place = await reverseGeocode(coords.latitude, coords.longitude);
          searchCity(place);
        } catch (locationError) {
          setLocationLoading(false);
          setError(locationError.message || 'We could not find your location. Search for a city instead.');
        }
      },
      () => {
        setLocationLoading(false);
        setError('We could not access your location. Check browser permissions or search for a city.');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  useEffect(() => {
    searchCity(DEFAULT_CITY);
    return () => controller.current?.abort();
  }, []);

  return (
    <div className="app-shell" id="top">
      <div className="page-wrap">
        <Header city={city} loading={loading} unit={unit} searchRevision={searchRevision} onUnitChange={setUnit} onSearch={searchCity} onSelectLocation={searchCity} onLocate={useMyLocation} onReset={resetToDefault} locationLoading={locationLoading} />
        <main>
          <ErrorBanner message={error} notice={notice} onRetry={() => searchCity(city)} onReset={resetToDefault} />
          {loading && !weather ? <LoadingSkeleton /> : (
            <div className="dashboard-grid">
              <div className="primary-column">
                <CurrentWeather weather={weather} loading={loading} unit={unit} />
                <WeatherDetails weather={weather} unit={unit} />
                <HourlyForecast weather={weather} unit={unit} />
              </div>
              <aside className="secondary-column">
                <WeeklyForecast weather={weather} unit={unit} />
                <SunCycleCard weather={weather} />
                <div className="source-note"><span className="source-mark">W</span><span>Weather data by <strong>{weather?.provider || 'OpenWeatherMap'}</strong></span><span className={`source-live${weather ? '' : ' source-idle'}`}><i /> {loading ? 'UPDATING' : weather ? 'LIVE' : 'WAITING'}</span></div>
              </aside>
            </div>
          )}
        </main>
        <footer className="page-footer"><span>Weatherly <span className="brand-period">.</span></span><span>Clear skies ahead.</span></footer>
      </div>
    </div>
  );
}