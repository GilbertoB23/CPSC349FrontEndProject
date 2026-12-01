import React, { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Route,
  Routes,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import {
  cityLabel,
  fetchCurrentWeather,
  fetchWeather,
  formatCityTime,
  weatherEmoji,
} from "./weather.js";

const DEFAULT_CITY = "Fullerton";
const CITY_STORAGE_KEY = "weather-forecast-city";
const SAVED_STORAGE_KEY = "weather-forecast-saved-cities";

function readSavedCities() {
  const saved = JSON.parse(localStorage.getItem(SAVED_STORAGE_KEY) || "[]");
  return Array.isArray(saved) ? saved.filter((city) => typeof city === "string") : [];
}

function App() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedCity = searchParams.get("city");
  const [city, setCity] = useState(
    () => localStorage.getItem(CITY_STORAGE_KEY) || DEFAULT_CITY,
  );
  const [savedCities, setSavedCities] = useState(readSavedCities);
  const [weather, setWeather] = useState(null);
  const [weatherStatus, setWeatherStatus] = useState("loading");
  const [weatherError, setWeatherError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    if (requestedCity && requestedCity !== city) {
      setCity(requestedCity);
    }
  }, [requestedCity, city]);

  useEffect(() => {
    localStorage.setItem(CITY_STORAGE_KEY, city);
    let active = true;

    setWeatherStatus("loading");
    setWeatherError("");
    fetchWeather(city)
      .then((result) => {
        if (!active) return;
        setWeather(result);
        setWeatherStatus("ready");
      })
      .catch((error) => {
        if (!active) return;
        setWeatherError(error.message);
        setWeatherStatus("error");
      });

    return () => {
      active = false;
    };
  }, [city, refreshKey]);

  function searchCity(value) {
    const nextCity = value.trim();
    if (!nextCity) return;
    setCity(nextCity);
    navigate(`/forecast?city=${encodeURIComponent(nextCity)}`);
  }

  function saveCity(value) {
    const nextCity = value.trim();
    if (!nextCity) return;
    const exists = savedCities.some(
      (savedCity) => savedCity.toLowerCase() === nextCity.toLowerCase(),
    );
    if (exists) return;
    const updated = [...savedCities, nextCity];
    localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(updated));
    setSavedCities(updated);
  }

  function removeCity(value) {
    const updated = savedCities.filter((savedCity) => savedCity !== value);
    localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(updated));
    setSavedCities(updated);
  }

  return (
    <div className="app-shell">
      <Header />
      <Routes>
        <Route
          path="/"
          element={
            <Dashboard
              city={city}
              weather={weather}
              status={weatherStatus}
              error={weatherError}
              savedCities={savedCities}
              onSearch={searchCity}
              onSave={() => saveCity(city)}
              onRetry={() => setRefreshKey((key) => key + 1)}
            />
          }
        />
        <Route
          path="/forecast"
          element={
            <ForecastPage
              city={city}
              weather={weather}
              status={weatherStatus}
              error={weatherError}
              onSearch={searchCity}
              isSaved={savedCities.some(
                (savedCity) => savedCity.toLowerCase() === city.toLowerCase(),
              )}
              onSave={() => saveCity(city)}
              onRetry={() => setRefreshKey((key) => key + 1)}
            />
          }
        />
        <Route
          path="/locations"
          element={
            <LocationsPage
              cities={savedCities}
              onAdd={saveCity}
              onRemove={removeCity}
              onSearch={searchCity}
            />
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <Footer />
    </div>
  );
}

function Header() {
  return (
    <header className="site-header">
      <Link className="brand" to="/" aria-label="Weather Forecast home">
        <span className="brand-icon" aria-hidden="true">☀</span>
        <span>weather<span className="brand-light">forecast</span></span>
      </Link>
      <nav className="main-nav" aria-label="Main navigation">
        <NavLink className="nav-link" to="/" end>Dashboard</NavLink>
        <NavLink className="nav-link" to="/forecast">Forecast</NavLink>
        <NavLink className="nav-link" to="/locations">Saved locations</NavLink>
      </nav>
      <span className="header-date">
        {new Intl.DateTimeFormat("en-US", {
          weekday: "long",
          month: "long",
          day: "numeric",
        }).format(new Date())}
      </span>
    </header>
  );
}

function SearchForm({ placeholder, buttonLabel, onSearch, className = "" }) {
  const [value, setValue] = useState("");

  function submit(event) {
    event.preventDefault();
    onSearch(value);
    setValue("");
  }

  return (
    <form className={`search-form ${className}`} onSubmit={submit} role="search">
      <label className="visually-hidden" htmlFor={`city-search-${buttonLabel}`}>
        Search for a city
      </label>
      <span className="search-icon" aria-hidden="true">⌕</span>
      <input
        id={`city-search-${buttonLabel}`}
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder={placeholder}
        autoComplete="off"
        required
      />
      <button className="button button-primary" type="submit">{buttonLabel}</button>
    </form>
  );
}

function WeatherMessage({ status, error, onRetry }) {
  if (status === "loading") {
    return <p className="weather-message" role="status">Loading weather…</p>;
  }
  if (status === "error") {
    return (
      <div className="weather-message weather-error" role="alert">
        <p>{error}</p>
        {onRetry && <button className="button button-secondary" type="button" onClick={onRetry}>Try again</button>}
      </div>
    );
  }
  return null;
}

function Dashboard({
  city,
  weather,
  status,
  error,
  savedCities,
  onSearch,
  onSave,
  onRetry,
}) {
  const navigate = useNavigate();

  return (
    <main>
      <section className="welcome-row">
        <div>
          <p className="eyebrow">YOUR WEATHER, AT A GLANCE</p>
          <h1>Weather around you</h1>
          <p className="muted">Search a city to see current conditions and the forecast.</p>
        </div>
        <SearchForm
          placeholder="Search a city..."
          buttonLabel="Search"
          onSearch={onSearch}
        />
      </section>

      {status !== "ready" ? (
        <WeatherMessage
          status={status}
          error={error}
          onRetry={onRetry}
        />
      ) : (
        <>
          <CurrentWeather
            current={weather.current}
            onSave={onSave}
            isSaved={savedCities.some(
              (savedCity) => savedCity.toLowerCase() === city.toLowerCase(),
            )}
          />
          <section className="content-section" aria-labelledby="weekly-heading">
            <div className="section-heading">
              <div>
                <p className="eyebrow">PLAN AHEAD</p>
                <h2 id="weekly-heading">5-day forecast</h2>
              </div>
              <Link className="text-link" to={`/forecast?city=${encodeURIComponent(city)}`}>
                Full forecast <span aria-hidden="true">→</span>
              </Link>
            </div>
            <div className="forecast-grid">
              {weather.forecast.map((day) => (
                <ForecastCard key={day.date} day={day} />
              ))}
            </div>
          </section>
          <section className="bottom-row" aria-label="More weather information">
            <SunCard current={weather.current} />
            <article className="info-card saved-card">
              <div className="info-card-heading">
                <div>
                  <p className="eyebrow">QUICK ACCESS</p>
                  <h2>Saved locations</h2>
                </div>
                <Link className="text-link" to="/locations">See all <span aria-hidden="true">→</span></Link>
              </div>
              {savedCities.length === 0 ? (
                <p className="muted empty-saved">Save a city from its forecast for quick access.</p>
              ) : (
                savedCities.slice(0, 3).map((savedCity) => (
                  <button
                    className="saved-location saved-location-button"
                    key={savedCity}
                    onClick={() => navigate(`/forecast?city=${encodeURIComponent(savedCity)}`)}
                  >
                    <span className="location-symbol" aria-hidden="true">📍</span>
                    <span className="location-name"><strong>{savedCity}</strong></span>
                    <span className="text-link">View forecast →</span>
                  </button>
                ))
              )}
            </article>
          </section>
        </>
      )}
    </main>
  );
}

function CurrentWeather({ current, onSave, isSaved }) {
  const condition = current.weather[0];
  const temperature = Math.round(current.main.temp);

  return (
    <section className="weather-hero" aria-labelledby="current-weather-heading">
      <div className="hero-topline">
        <div>
          <p className="eyebrow eyebrow-light">CURRENT WEATHER</p>
          <h2 id="current-weather-heading">{cityLabel(current)}</h2>
          <p className="hero-subtitle">
            {formatCityTime(current.dt, current.timezone, {
              weekday: "long",
              month: "long",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}
          </p>
        </div>
        <button
          className="icon-button save-button"
          type="button"
          onClick={onSave}
          aria-label={isSaved ? "Location saved" : "Save this location"}
          title={isSaved ? "Location saved" : "Save this location"}
        >
          {isSaved ? "♥" : "♡"}
        </button>
      </div>
      <div className="current-weather">
        <div className="temperature-block">
          <span className="weather-icon" aria-hidden="true">{weatherEmoji(condition.icon)}</span>
          <p className="temperature">{temperature}<span>°</span></p>
        </div>
        <div className="condition-block">
          <p className="condition">{capitalize(condition.description)}</p>
          <p className="feels-like">Feels like {Math.round(current.main.feels_like)}°</p>
          <p className="high-low">Humidity: {current.main.humidity}%</p>
        </div>
      </div>
      <div className="weather-stats" aria-label="Current weather details">
        <Stat icon="💧" label="Humidity" value={`${current.main.humidity}%`} />
        <Stat icon="🌬️" label="Wind speed" value={`${Math.round(current.wind.speed)} mph`} />
        <Stat icon="🌡️" label="Feels like" value={`${Math.round(current.main.feels_like)}°`} />
        <Stat
          icon="👁️"
          label="Visibility"
          value={current.visibility == null ? "—" : `${Math.round(current.visibility / 1609)} mi`}
        />
      </div>
    </section>
  );
}

function Stat({ icon, label, value }) {
  return (
    <div className="stat">
      <span className="stat-icon" aria-hidden="true">{icon}</span>
      <span className="stat-label">{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function ForecastCard({ day }) {
  return (
    <article className="forecast-card">
      <p className="forecast-day">{day.label}</p>
      <span className="forecast-icon" role="img" aria-label={capitalize(day.condition)}>
        {weatherEmoji(day.icon)}
      </span>
      <p className="forecast-condition">{capitalize(day.condition)}</p>
      <p className="forecast-temps"><strong>{Math.round(day.high)}°</strong><span>{Math.round(day.low)}°</span></p>
    </article>
  );
}

function ForecastPage({
  city,
  weather,
  status,
  error,
  onSearch,
  isSaved,
  onSave,
  onRetry,
}) {
  const navigate = useNavigate();

  return (
    <main className="inner-page">
      <p className="eyebrow">LOCATION FORECAST</p>
      <div className="page-title-row">
        <div>
          <h1>{weather ? cityLabel(weather.current) : city}</h1>
          <p className="muted">Current conditions and the five-day forecast</p>
        </div>
        <button className="button button-secondary" type="button" onClick={onSave}>
          {isSaved ? "♥ Saved" : "♡ Save location"}
        </button>
      </div>
      <SearchForm
        placeholder="Search another city..."
        buttonLabel="Search"
        onSearch={onSearch}
      />
      {status !== "ready" ? (
        <WeatherMessage
          status={status}
          error={error}
          onRetry={onRetry}
        />
      ) : (
        <>
          <CurrentWeather
            current={weather.current}
            onSave={onSave}
            isSaved={isSaved}
          />
          <section className="content-section detail-forecast" aria-labelledby="week-heading">
            <div className="section-heading">
              <div>
                <p className="eyebrow">THE WEEK AHEAD</p>
                <h2 id="week-heading">5-day forecast</h2>
              </div>
            </div>
            <div className="week-list">
              {weather.forecast.map((day) => (
                <ForecastRow key={day.date} day={day} />
              ))}
            </div>
            <p className="forecast-note">
              Forecast data is provided by OpenWeather. Daily temperatures are based on available forecast intervals.
            </p>
          </section>
          <button className="text-link back-to-dashboard" onClick={() => navigate("/")}>
            ← Back to dashboard
          </button>
        </>
      )}
    </main>
  );
}

function ForecastRow({ day }) {
  const range = Math.max(1, day.high - day.low);
  const start = Math.min(75, Math.max(5, ((day.low + 10) / 130) * 100));
  const width = Math.min(90 - start, Math.max(8, (range / 130) * 100));

  return (
    <div className="week-row">
      <strong>{day.label}</strong>
      <span className="week-date">{day.shortDate}</span>
      <span className="week-icon" role="img" aria-label={capitalize(day.condition)}>
        {weatherEmoji(day.icon)}
      </span>
      <span className="week-condition">{capitalize(day.condition)}</span>
      <span className="week-rain">{day.rain ? `${day.rain}%` : ""}</span>
      <div className="week-bar" aria-hidden="true">
        <span style={{ "--bar-start": `${start}%`, "--bar-end": `${start + width}%` }} />
      </div>
      <strong>{Math.round(day.high)}°</strong>
      <span className="week-low">{Math.round(day.low)}°</span>
    </div>
  );
}

function SunCard({ current }) {
  const sunrise = formatCityTime(current.sys.sunrise, current.timezone, {
    hour: "numeric",
    minute: "2-digit",
  });
  const sunset = formatCityTime(current.sys.sunset, current.timezone, {
    hour: "numeric",
    minute: "2-digit",
  });
  const daylightMinutes = Math.max(0, Math.round((current.sys.sunset - current.sys.sunrise) / 60));

  return (
    <article className="info-card sun-card">
      <div className="info-card-heading">
        <div>
          <p className="eyebrow">DAYLIGHT</p>
          <h2>Sunrise &amp; sunset</h2>
        </div>
        <span className="info-emoji" aria-hidden="true">🌅</span>
      </div>
      <div className="sun-times">
        <div><span className="muted">Sunrise</span><strong>{sunrise}</strong></div>
        <div><span className="muted">Sunset</span><strong>{sunset}</strong></div>
      </div>
      <div className="sun-track" aria-hidden="true"><span /></div>
      <p className="sunlight-note">
        {Math.floor(daylightMinutes / 60)} hours {daylightMinutes % 60} minutes of daylight
      </p>
    </article>
  );
}

function LocationsPage({ cities, onAdd, onRemove, onSearch }) {
  const [query, setQuery] = useState("");
  const [weatherByCity, setWeatherByCity] = useState({});
  const [errors, setErrors] = useState({});

  useEffect(() => {
    let active = true;
    Promise.all(
      cities.map(async (city) => {
        try {
          return [city, await fetchCurrentWeather(city), ""];
        } catch (error) {
          return [city, null, error.message];
        }
      }),
    ).then((results) => {
      if (!active) return;
      setWeatherByCity(Object.fromEntries(results.map(([city, data]) => [city, data])));
      setErrors(Object.fromEntries(results.filter(([, , error]) => error).map(([city, , error]) => [city, error])));
    });
    return () => {
      active = false;
    };
  }, [cities]);

  function addLocation(event) {
    event.preventDefault();
    const value = query.trim();
    if (!value) return;
    onAdd(value);
    setQuery("");
  }

  return (
    <main className="inner-page">
      <p className="eyebrow">YOUR FAVORITES</p>
      <div className="page-title-row">
        <div>
          <h1>Saved locations</h1>
          <p className="muted">Your favorite places, all in one spot.</p>
        </div>
        <span className="location-count">{cities.length} {cities.length === 1 ? "location" : "locations"}</span>
      </div>
      <form className="search-form location-search" onSubmit={addLocation} role="search">
        <label className="visually-hidden" htmlFor="saved-city-search">Add a city to saved locations</label>
        <span className="search-icon" aria-hidden="true">⌕</span>
        <input
          id="saved-city-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search for a city to add..."
          autoComplete="off"
          required
        />
        <button className="button button-primary" type="submit">Add city</button>
      </form>
      {cities.length === 0 ? (
        <p className="empty-locations">No saved locations yet. Add a city above or save one from its forecast.</p>
      ) : (
        <section className="location-list" aria-label="Favorite cities">
          {cities.map((city) => (
            <LocationCard
              city={city}
              weather={weatherByCity[city]}
              error={errors[city]}
              key={city}
              onRemove={() => onRemove(city)}
              onView={() => onSearch(city)}
            />
          ))}
        </section>
      )}
      <p className="forecast-note">Saved locations are stored in this browser.</p>
    </main>
  );
}

function LocationCard({ city, weather, error, onRemove, onView }) {
  return (
    <article className="location-card">
      <div className="location-card-main">
        <span className="large-weather-icon" aria-hidden="true">
          {weather ? weatherEmoji(weather.weather[0].icon) : "📍"}
        </span>
        <div className="location-card-title">
          <h2>{weather ? cityLabel(weather) : city}</h2>
          <p className="muted">
            {error ? error : weather ? capitalize(weather.weather[0].description) : "Loading weather…"}
          </p>
          {weather && <span className="condition-pill">{capitalize(weather.weather[0].description)}</span>}
        </div>
        <div className="location-card-temp">
          {weather ? (
            <>
              <strong>{Math.round(weather.main.temp)}°</strong>
              <span className="muted">Feels like {Math.round(weather.main.feels_like)}°</span>
            </>
          ) : <strong>—</strong>}
        </div>
      </div>
      <div className="location-card-footer">
        {weather && (
          <>
            <div className="location-fact"><span aria-hidden="true">💧</span> Humidity <strong>{weather.main.humidity}%</strong></div>
            <div className="location-fact"><span aria-hidden="true">🌬️</span> Wind <strong>{Math.round(weather.wind.speed)} mph</strong></div>
          </>
        )}
        <button className="text-link" type="button" onClick={onView}>View forecast <span aria-hidden="true">→</span></button>
        <button className="text-link remove-location" type="button" onClick={onRemove}>Remove</button>
      </div>
    </article>
  );
}

function NotFound() {
  return (
    <main className="inner-page">
      <h1>Page not found</h1>
      <p className="muted">That page doesn’t exist.</p>
      <Link className="text-link" to="/">Return to dashboard →</Link>
    </main>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <span>Weather Forecast</span>
      <span>Weather data provided by OpenWeather.</span>
    </footer>
  );
}

function capitalize(value) {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : "";
}

export default App;
