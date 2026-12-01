const API_ROOT = "https://api.openweathermap.org/data/2.5";
const API_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY;

async function requestWeather(path, city) {
  if (!API_KEY || API_KEY === "your_openweather_api_key") {
    throw new Error(
      "Add your OpenWeather API key to .env.local as VITE_OPENWEATHER_API_KEY.",
    );
  }

  const params = new URLSearchParams({
    q: city,
    units: "imperial",
    appid: API_KEY,
  });
  const response = await fetch(`${API_ROOT}/${path}?${params}`);
  const result = await response.json();

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error("OpenWeather rejected the API key. Check your .env.local file.");
    }
    if (response.status === 404) {
      throw new Error(`Could not find "${city}". Check the spelling and try again.`);
    }
    throw new Error(result.message || "Unable to load weather right now.");
  }

  return result;
}

export async function fetchWeather(city) {
  const [current, forecast] = await Promise.all([
    requestWeather("weather", city),
    requestWeather("forecast", city),
  ]);
  return { current, forecast: groupForecast(forecast, current.dt) };
}

export async function fetchCurrentWeather(city) {
  return requestWeather("weather", city);
}

function groupForecast(result, currentTimestamp) {
  const days = new Map();
  const offset = result.city.timezone;
  const today = new Date((currentTimestamp + offset) * 1000)
    .toISOString()
    .slice(0, 10);

  for (const period of result.list) {
    const localDate = new Date((period.dt + offset) * 1000)
      .toISOString()
      .slice(0, 10);
    const day = days.get(localDate) ?? {
      date: localDate,
      periods: [],
      high: -Infinity,
      low: Infinity,
      rain: 0,
    };

    day.periods.push(period);
    day.high = Math.max(day.high, period.main.temp_max);
    day.low = Math.min(day.low, period.main.temp_min);
    day.rain = Math.max(day.rain, period.pop ?? 0);
    days.set(localDate, day);
  }

  return [...days.values()].slice(0, 5).map((day, index) => {
    const representative =
      day.periods.find((period) => {
        const hour = new Date((period.dt + offset) * 1000).getUTCHours();
        return hour >= 11 && hour <= 14;
      }) ?? day.periods[Math.floor(day.periods.length / 2)];
    const date = new Date(`${day.date}T12:00:00Z`);

    return {
      ...day,
      label: day.date === today
        ? "Today"
        : new Intl.DateTimeFormat("en-US", {
            weekday: "long",
            timeZone: "UTC",
          }).format(date),
      shortDate: new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      }).format(date),
      condition: representative.weather[0].description,
      icon: representative.weather[0].icon,
      rain: Math.round(day.rain * 100),
    };
  });
}

export function weatherEmoji(iconCode) {
  const icon = iconCode?.slice(0, 2);
  const icons = {
    "01": "☀️",
    "02": "🌤️",
    "03": "☁️",
    "04": "☁️",
    "09": "🌧️",
    "10": "🌦️",
    "11": "⛈️",
    "13": "❄️",
    "50": "🌫️",
  };
  return icons[icon] ?? "🌡️";
}

export function formatCityTime(timestamp, timezoneOffset, options) {
  return new Intl.DateTimeFormat("en-US", {
    ...options,
    timeZone: "UTC",
  }).format(new Date((timestamp + timezoneOffset) * 1000));
}

export function cityLabel(current) {
  return [current.name, current.sys.country].filter(Boolean).join(", ");
}
