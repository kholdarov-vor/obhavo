const OWM_BASE = 'https://api.openweathermap.org/data/2.5';
const METEO_BASE = 'https://api.open-meteo.com/v1/forecast';
const ICON_BASE = 'https://openweathermap.org/img/wn';
const API_KEY = import.meta.env.VITE_WEATHER_API_KEY || 'f4541e72bdbcccf53f207349e6f8f1e8';

const WEATHER_CODES = {
  0: ['Clear sky', '01'], 1: ['Mainly clear', '02'], 2: ['Partly cloudy', '03'], 3: ['Overcast', '04'],
  45: ['Fog', '50'], 48: ['Rime fog', '50'], 51: ['Light drizzle', '09'], 53: ['Drizzle', '09'],
  55: ['Heavy drizzle', '09'], 56: ['Freezing drizzle', '13'], 57: ['Freezing drizzle', '13'],
  61: ['Light rain', '10'], 63: ['Rain', '10'], 65: ['Heavy rain', '09'], 66: ['Freezing rain', '13'],
  67: ['Heavy freezing rain', '13'], 71: ['Light snow', '13'], 73: ['Snow', '13'], 75: ['Heavy snow', '13'],
  77: ['Snow grains', '13'], 80: ['Rain showers', '09'], 81: ['Rain showers', '09'], 82: ['Heavy showers', '09'],
  85: ['Snow showers', '13'], 86: ['Heavy snow showers', '13'], 95: ['Thunderstorm', '11'],
  96: ['Thunderstorm with hail', '11'], 99: ['Thunderstorm with hail', '11'],
};

function iconUrl(code, isDay = true) {
  const iconCode = /^[0-9]{2}[dn]$/.test(code) ? code : `${code}${isDay ? 'd' : 'n'}`;
  return `${ICON_BASE}/${iconCode}@2x.png`;
}

function getProvider() {
  return import.meta.env.VITE_WEATHER_PROVIDER?.trim().toLowerCase() || 'openweathermap';
}

async function getJson(url, signal) {
  let response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Could not reach the weather service. Check your connection and try again.');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const code = data?.cod || data?.error?.code;
    const message = Number(code) === 401 || code === 2006 || code === 2007
      ? 'The weather API key was rejected. Check VITE_WEATHER_API_KEY in .env.'
      : Number(code) === 404 || code === 1006
        ? 'We could not find that place. Try a city name, postal code, or region.'
        : data?.message || data?.error?.message || 'Weather data is temporarily unavailable. Please try again.';
    throw new Error(message);
  }
  return data;
}

function normalizeLocation(place) {
  return {
    name: place.name,
    state: place.state || '',
    country: place.country || '',
    lat: place.lat,
    lon: place.lon,
    localNames: place.local_names || {},
  };
}

export async function searchLocations(query, signal) {
  const value = String(query || '').trim();
  if (value.length < 2) return [];

  if (getProvider() === 'weatherapi') {
    const params = new URLSearchParams({ key: API_KEY, q: value });
    const results = await getJson(`https://api.weatherapi.com/v1/search.json?${params}`, signal);
    return results.map((place) => normalizeLocation({ name: place.name, state: place.region, country: place.country, lat: place.lat, lon: place.lon }));
  }

  const params = new URLSearchParams({ q: value, limit: '5', appid: API_KEY });
  const results = await getJson(`https://api.openweathermap.org/geo/1.0/direct?${params}`, signal);
  return results.map(normalizeLocation);
}

export async function reverseGeocode(lat, lon, signal) {
  if (getProvider() === 'weatherapi') {
    const results = await searchLocations(`${lat},${lon}`, signal);
    return results[0] || { name: `${lat.toFixed(2)}, ${lon.toFixed(2)}`, lat, lon, country: '', state: '' };
  }

  const params = new URLSearchParams({ lat: String(lat), lon: String(lon), limit: '1', appid: API_KEY });
  const results = await getJson(`https://api.openweathermap.org/geo/1.0/reverse?${params}`, signal);
  return results[0]
    ? normalizeLocation(results[0])
    : { name: `${lat.toFixed(2)}, ${lon.toFixed(2)}`, lat, lon, country: '', state: '' };
}

function windDirection(degrees = 0) {
  return ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(degrees / 45) % 8];
}

function localDateKey(timestamp, offsetSeconds = 0) {
  return new Date((timestamp + offsetSeconds) * 1000).toISOString().slice(0, 10);
}

function localClock(timestamp, offsetSeconds = 0) {
  return new Date((timestamp + offsetSeconds) * 1000).toISOString().slice(11, 16);
}

function normalizeOwmCurrent(data) {
  const condition = data.weather?.[0] || {};
  const daylight = data.dt >= data.sys.sunrise && data.dt < data.sys.sunset;
  return {
    tempC: data.main.temp,
    feelsLikeC: data.main.feels_like,
    humidity: data.main.humidity,
    windKph: (data.wind?.speed || 0) * 3.6,
    windDirection: windDirection(data.wind?.deg),
    windDeg: data.wind?.deg || 0,
    uvIndex: null,
    visibilityKm: data.visibility == null ? null : data.visibility / 1000,
    pressureHpa: data.main.pressure,
    conditionText: condition.main || 'Weather conditions',
    description: condition.description || '',
    icon: iconUrl(condition.icon || '01d'),
    isDay: daylight,
    observedAt: data.dt,
    sunriseAt: data.sys.sunrise,
    sunsetAt: data.sys.sunset,
    sunrise: localClock(data.sys.sunrise, data.timezone),
    sunset: localClock(data.sys.sunset, data.timezone),
    timezoneOffset: data.timezone || 0,
    localDate: localDateKey(data.dt, data.timezone),
    localTime: localClock(data.dt, data.timezone),
  };
}

function normalizeOwmForecast(list, offsetSeconds) {
  const groups = new Map();
  for (const entry of list) {
    const date = localDateKey(entry.dt, offsetSeconds);
    const localHour = Number(localClock(entry.dt, offsetSeconds).slice(0, 2));
    const group = groups.get(date) || { date, entries: [], minC: Infinity, maxC: -Infinity, precipChance: 0 };
    group.entries.push({ entry, localHour });
    group.minC = Math.min(group.minC, entry.main.temp_min ?? entry.main.temp);
    group.maxC = Math.max(group.maxC, entry.main.temp_max ?? entry.main.temp);
    group.precipChance = Math.max(group.precipChance, (entry.pop || 0) * 100);
    groups.set(date, group);
  }

  const daily = [...groups.values()].map((group) => {
    const { entry } = group.entries.reduce((closest, candidate) =>
      Math.abs(candidate.localHour - 12) < Math.abs(closest.localHour - 12) ? candidate : closest,
    group.entries[0]);
    const condition = entry.weather?.[0] || {};
    return {
      date: group.date,
      minC: group.minC,
      maxC: group.maxC,
      conditionText: condition.description || condition.main || 'Forecast',
      icon: iconUrl(condition.icon || '01d'),
      precipChance: Math.round(group.precipChance),
    };
  });

  const hourly = list.map((entry) => {
    const condition = entry.weather?.[0] || {};
    return {
      timestamp: entry.dt,
      localDate: localDateKey(entry.dt, offsetSeconds),
      localTime: localClock(entry.dt, offsetSeconds),
      tempC: entry.main.temp,
      conditionText: condition.description || condition.main || 'Forecast',
      icon: iconUrl(condition.icon || '01d'),
      precipChance: Math.round((entry.pop || 0) * 100),
    };
  });
  return { daily, hourly };
}

function normalizeMeteo(supplement) {
  if (!supplement?.hourly || !supplement?.daily) return null;
  const { hourly, daily } = supplement;
  return {
    hourly: hourly.time.map((time, index) => {
      const code = WEATHER_CODES[hourly.weather_code[index]] || ['Forecast', '03'];
      return {
        timestamp: Date.parse(`${time}:00Z`) / 1000,
        localDate: time.slice(0, 10),
        localTime: time.slice(11, 16),
        tempC: hourly.temperature_2m[index],
        conditionText: code[0],
        icon: iconUrl(code[1], true),
        precipChance: hourly.precipitation_probability?.[index] ?? 0,
        uvIndex: hourly.uv_index?.[index] ?? null,
      };
    }),
    daily: daily.time.map((date, index) => {
      const code = WEATHER_CODES[daily.weather_code[index]] || ['Forecast', '03'];
      return {
        date,
        minC: daily.temperature_2m_min[index],
        maxC: daily.temperature_2m_max[index],
        conditionText: code[0],
        icon: iconUrl(code[1]),
        precipChance: daily.precipitation_probability_max?.[index] ?? 0,
        uvIndex: daily.uv_index_max?.[index] ?? null,
        sunrise: daily.sunrise?.[index]?.slice(11, 16),
        sunset: daily.sunset?.[index]?.slice(11, 16),
      };
    }),
  };
}

async function fetchOpenWeatherMap(query, signal, apiKey) {
  const currentUrl = new URL(`${OWM_BASE}/weather`);
  const locationParams = typeof query === 'string' ? { q: query } : { lat: query.lat, lon: query.lon };
  currentUrl.search = new URLSearchParams({ ...locationParams, appid: apiKey, units: 'metric' });
  const currentData = await getJson(currentUrl, signal);

  const forecastUrl = new URL(`${OWM_BASE}/forecast`);
  forecastUrl.search = new URLSearchParams({ lat: currentData.coord.lat, lon: currentData.coord.lon, appid: apiKey, units: 'metric' });
  const meteoUrl = new URL(METEO_BASE);
  meteoUrl.search = new URLSearchParams({
    latitude: currentData.coord.lat,
    longitude: currentData.coord.lon,
    timezone: 'auto',
    forecast_days: '7',
    hourly: 'temperature_2m,precipitation_probability,weather_code,uv_index',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,sunrise,sunset',
  });

  const [forecastData, meteoResult] = await Promise.all([
    getJson(forecastUrl, signal),
    getJson(meteoUrl, signal).then((data) => ({ data })).catch((error) => ({ error })),
  ]);
  const current = normalizeOwmCurrent(currentData);
  const owmForecast = normalizeOwmForecast(forecastData.list || [], current.timezoneOffset);
  const meteo = meteoResult.data ? normalizeMeteo(meteoResult.data) : null;
  const meteoDays = new Map((meteo?.daily || []).map((day) => [day.date, day]));
  const owmDays = new Map(owmForecast.daily.map((day) => [day.date, day]));
  const days = meteo?.daily.map((day) => ({ ...day, ...owmDays.get(day.date) })) || owmForecast.daily;
  const todaySupplement = meteoDays.get(current.localDate);
  const currentHour = `${current.localDate}T${current.localTime.slice(0, 2)}`;

  const currentUvHour = meteo?.hourly.find((hour) => `${hour.localDate}T${hour.localTime.slice(0, 2)}` === currentHour);
  current.uvIndex = currentUvHour?.uvIndex ?? todaySupplement?.uvIndex ?? null;
  if (todaySupplement?.sunrise && todaySupplement?.sunset) {
    current.sunrise = todaySupplement.sunrise;
    current.sunset = todaySupplement.sunset;
  }

  return {
    provider: 'OpenWeatherMap',
    location: {
      name: currentData.name,
      country: currentData.sys.country,
      lat: currentData.coord.lat,
      lon: currentData.coord.lon,
      timezoneOffset: current.timezoneOffset,
    },
    current,
    forecast: {
      hourly: meteo?.hourly.filter((hour) => `${hour.localDate}T${hour.localTime.slice(0, 2)}` >= currentHour).slice(0, 36) || owmForecast.hourly,
      daily: days.slice(0, 7),
      dailyComplete: days.length >= 7,
      hourlyIsThreeHourly: !meteo,
    },
  };
}

function normalizeWeatherApi(data) {
  const currentData = data.current;
  const forecastDays = data.forecast.forecastday;
  const currentDate = forecastDays[0].date;
  const localEpoch = (time) => {
    const match = time.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (!match) return Date.parse(`${currentDate}T${time}:00Z`) / 1000;
    let hour = Number(match[1]) % 12;
    if (match[3].toUpperCase() === 'PM') hour += 12;
    return Date.parse(`${currentDate}T00:00:00Z`) / 1000 + hour * 3600 + Number(match[2]) * 60;
  };
  const sunrise = forecastDays[0].astro.sunrise;
  const sunset = forecastDays[0].astro.sunset;
  const localTime = data.location.localtime.slice(11, 16);
  const current = {
    tempC: currentData.temp_c,
    feelsLikeC: currentData.feelslike_c,
    humidity: currentData.humidity,
    windKph: currentData.wind_kph,
    windDirection: currentData.wind_dir,
    windDeg: currentData.wind_degree,
    uvIndex: currentData.uv,
    visibilityKm: currentData.vis_km,
    pressureHpa: currentData.pressure_mb,
    conditionText: currentData.condition.text,
    description: currentData.condition.text,
    icon: currentData.condition.icon.startsWith('//') ? `https:${currentData.condition.icon}` : currentData.condition.icon,
    isDay: Boolean(currentData.is_day),
    observedAt: localEpoch(localTime),
    sunriseAt: localEpoch(sunrise),
    sunsetAt: localEpoch(sunset),
    sunrise,
    sunset,
    timezoneOffset: 0,
    localDate: forecastDays[0].date,
    localTime,
  };
  return {
    provider: 'WeatherAPI',
    location: { name: data.location.name, country: data.location.country, timezone: data.location.tz_id, lat: data.location.lat, lon: data.location.lon, timezoneOffset: 0 },
    current,
    forecast: {
      daily: forecastDays.map((day) => ({ date: day.date, minC: day.day.mintemp_c, maxC: day.day.maxtemp_c, conditionText: day.day.condition.text, icon: `https:${day.day.condition.icon}`, precipChance: day.day.daily_chance_of_rain, uvIndex: day.day.uv })),
      hourly: forecastDays.flatMap((day) => day.hour.map((hour) => ({ timestamp: hour.time_epoch, localDate: day.date, localTime: hour.time.slice(11, 16), tempC: hour.temp_c, conditionText: hour.condition.text, icon: hour.condition.icon.startsWith('//') ? `https:${hour.condition.icon}` : hour.condition.icon, precipChance: hour.chance_of_rain }))).filter((hour) => `${hour.localDate}T${hour.localTime}` >= `${current.localDate}T${current.localTime.slice(0, 2)}:00`).slice(0, 36),
      dailyComplete: forecastDays.length >= 7,
      hourlyIsThreeHourly: false,
    },
  };
}

export async function fetchWeather(query, signal) {
  if (getProvider() === 'weatherapi') {
    const locationQuery = typeof query === 'string' ? query : `${query.lat},${query.lon}`;
    const params = new URLSearchParams({ key: API_KEY, q: locationQuery, days: '7', aqi: 'no', alerts: 'no' });
    const data = await getJson(`https://api.weatherapi.com/v1/forecast.json?${params}`, signal);
    return normalizeWeatherApi(data);
  }

  return fetchOpenWeatherMap(query, signal, API_KEY);
}

export function formatTemperature(value, unit) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  return `${Math.round(unit === 'F' ? value * 9 / 5 + 32 : value)}°`;
}

export function formatWind(valueKph, unit) {
  if (valueKph == null) return '—';
  return `${Math.round(unit === 'F' ? valueKph / 1.609344 : valueKph)} ${unit === 'F' ? 'mph' : 'km/h'}`;
}

export function formatVisibility(valueKm, unit) {
  if (valueKm == null) return '—';
  return `${(unit === 'F' ? valueKm / 1.609344 : valueKm).toFixed(1)} ${unit === 'F' ? 'mi' : 'km'}`;
}

export function formatForecastDate(date, options = { weekday: 'short' }) {
  return new Intl.DateTimeFormat('en', { ...options, timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));
}