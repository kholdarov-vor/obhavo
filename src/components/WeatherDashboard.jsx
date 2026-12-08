import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import Header from './Header.jsx';
import CurrentWeather from './CurrentWeather.jsx';
import WeatherDetails from './WeatherDetails.jsx';
import HourlyForecast from './HourlyForecast.jsx';
import WeeklyForecast from './WeeklyForecast.jsx';
import { fetchWeather } from '../services/weatherService.js';

export default function WeatherDashboard() {
  const [weather, setWeather] = useState(null);
  const [city, setCity] = useState('Toronto');
  const [loading, setLoading] = useState(true);
  const [locationLoading, setLocationLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const requestId = useRef(0);

  async function searchCity(value) {
    const query = String(value || '').trim();
    if (!query) {
      setNotice('Enter a city name to search.');
      setError('');
      return;
    }
    setNotice('');
    setError('');
    setLoading(true);
    const currentRequest = ++requestId.current;
    try {
      const result = await fetchWeather(query);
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

  function useMyLocation() {
    setNotice('');
    if (!navigator.geolocation) {
      setError('Location access is not available in this browser. Search for a city instead.');
      return;
    }
    setLocationLoading(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => searchCity(`${coords.latitude},${coords.longitude}`),
      () => {
        setLocationLoading(false);
        setError('We could not access your location. Check browser permissions or search for a city.');
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  }

  useEffect(() => {
    searchCity('Toronto');
  }, []);

  return (
    <div className="app-shell" id="top">
      <div className="page-wrap">
        <Header city={city} loading={loading} onSearch={searchCity} onLocate={useMyLocation} locationLoading={locationLoading} />
        <main>
          {(error || notice) && (
            <div className={`status-banner${error ? ' status-error' : ' status-notice'}`} role={error ? 'alert' : 'status'}>
              {error ? <AlertCircle size={18} /> : <span className="status-info-dot">i</span>}
              <span>{error || notice}</span>
              {error && <button type="button" onClick={() => searchCity(city)} aria-label="Retry weather request" title="Try again"><RefreshCw size={16} /></button>}
              {error && error.includes('VITE_WEATHER_API_KEY') && <code>.env.local</code>}
            </div>
          )}
          <div className="dashboard-grid">
            <div className="primary-column">
              <CurrentWeather weather={weather} loading={loading} />
              <WeatherDetails weather={weather} />
              <HourlyForecast weather={weather} />
            </div>
            <aside className="secondary-column">
              <WeeklyForecast weather={weather} />
              <div className="source-note"><span className="source-mark">W</span><span>Weather data by <strong>WeatherAPI.com</strong></span><span className={`source-live${weather ? '' : ' source-idle'}`}><i /> {weather ? 'LIVE' : 'WAITING'}</span></div>
            </aside>
          </div>
        </main>
        <footer className="page-footer"><span>Weatherly <span className="brand-period">.</span></span><span>Clear skies ahead.</span></footer>
      </div>
    </div>
  );
}