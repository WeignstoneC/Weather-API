/**
 * app.js
 * ─────────────────────────────────────────────────────────────
 * Main application controller for SkyCast Weather Dashboard.
 * Coordinates API calls, processes JSON data, and updates the DOM.
 *
 * Concepts from your notes used here:
 *  - DOM manipulation — getElementById, innerHTML (lesson 8)
 *  - Events — onclick, onkeydown, addEventListener (lesson 8)
 *  - Functions — declaration, calling, parameters (lesson 8)
 *  - JSON.parse / JSON.stringify (lesson 10)
 *  - if/else, for loops, forEach (lessons 5, 6)
 *  - fetch() / async-await / API (lesson 10)
 * ─────────────────────────────────────────────────────────────
 */

// ── App State ─────────────────────────────────────────────────
const AppState = {
  currentCity: "",
  currentUnit: "metric",  // "metric" = Celsius, "imperial" = Fahrenheit
  lastData: null,         // Stores last fetched raw JSON data
};

// ── On Page Load ──────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", function () {
  Helpers.startClock();

  const input = document.getElementById("city-input");
  if (input) {
    input.addEventListener("keydown", function (event) {
      if (event.key === "Enter") handleSearch();
    });
  }

  if (CONFIG.DEFAULT_CITY) {
    fetchAndRender(CONFIG.DEFAULT_CITY);
  }
});

// ── Search Handler ────────────────────────────────────────────
function handleSearch() {
  const input = document.getElementById("city-input");
  const city = input.value.trim();

  if (!city) {
    Helpers.showError("Please enter a city name.");
    return;
  }

  fetchAndRender(city);
}

function quickSearch(city) {
  document.getElementById("city-input").value = city;
  fetchAndRender(city);
}

// ── Core Fetch + Render ───────────────────────────────────────
async function fetchAndRender(city) {
  Helpers.toggleVisibility("loader", true);
  Helpers.toggleVisibility("dashboard", false);
  Helpers.toggleVisibility("empty-state", false);
  Helpers.toggleVisibility("error-msg", false);

  try {
    const { current, forecast } = await WeatherAPI.getAllWeatherData(
      city,
      AppState.currentUnit
    );

    AppState.lastData = { current, forecast };
    AppState.currentCity = city;

    renderCurrentWeather(current);
    renderInfoStrip(current);
    renderForecast(forecast, current.timezone);
    renderHourly(forecast, current.timezone);
    renderJsonViewer({ current, forecast });
    updateSkyBackground(current.weather[0].id, current.dt, current.sys);

    Helpers.toggleVisibility("loader", false);
    Helpers.toggleVisibility("dashboard", true);

  } catch (error) {
    Helpers.toggleVisibility("loader", false);
    Helpers.toggleVisibility("empty-state", true);
    Helpers.showError(error.message);
    console.error("Weather fetch error:", error);
  }
}

// ── Render: Current Weather ───────────────────────────────────
function renderCurrentWeather(data) {
  const unitSymbol = AppState.currentUnit === "metric" ? "°C" : "°F";
  const windUnit   = AppState.currentUnit;

  Helpers.setText("city-name",    data.name);
  Helpers.setText("country-name", data.sys.country);
  Helpers.setText("temp-value",   Math.round(data.main.temp));
  Helpers.setText("temp-unit",    unitSymbol);
  Helpers.setText("weather-desc",
    `${Helpers.getWeatherEmoji(data.weather[0].id)}  ${Helpers.titleCase(data.weather[0].description)}`
  );
  Helpers.setText("feels-like",   `${Math.round(data.main.feels_like)}${unitSymbol}`);
  Helpers.setText("weather-date", Helpers.formatDate(data.dt));

  const iconEl = document.getElementById("weather-icon");
  if (iconEl) {
    iconEl.src = WeatherAPI.getIconUrl(data.weather[0].icon, "4x");
    iconEl.alt = data.weather[0].description;
  }

  Helpers.setText("humidity",   `${data.main.humidity}%`);
  Helpers.setText("wind",       Helpers.formatWind(data.wind.speed, data.wind.deg, windUnit));
  Helpers.setText("pressure",   `${data.main.pressure} hPa`);
  Helpers.setText("visibility", data.visibility
    ? `${(data.visibility / 1000).toFixed(1)} km`
    : "N/A"
  );
}

// ── Render: Info Strip ────────────────────────────────────────
function renderInfoStrip(data) {
  const tz = data.timezone;
  const unitSymbol = AppState.currentUnit === "metric" ? "°C" : "°F";

  Helpers.setText("sunrise", Helpers.formatTime(data.sys.sunrise, tz));
  Helpers.setText("sunset",  Helpers.formatTime(data.sys.sunset,  tz));
  Helpers.setText("min-max",
    `${Math.round(data.main.temp_min)}${unitSymbol} / ${Math.round(data.main.temp_max)}${unitSymbol}`
  );

  const tempC = AppState.currentUnit === "metric"
    ? data.main.temp
    : Helpers.convertTemp(data.main.temp, "imperial", "metric");
  const dew = Helpers.calcDewPoint(tempC, data.main.humidity);
  const dewDisplay = AppState.currentUnit === "metric"
    ? `${dew}°C`
    : `${Math.round(Helpers.convertTemp(dew, "metric", "imperial"))}°F`;

  Helpers.setText("dew-point",   dewDisplay);
  Helpers.setText("cloud-cover", `${data.clouds.all}%`);
}

// ── Render: 5-Day Forecast ────────────────────────────────────
/**
 * Builds the 5-day forecast cards.
 * FIX: the original used getUTCHours() + (offset / 3600) which can exceed 24
 * or go negative at day boundaries, corrupting the midday-preference logic.
 * Use modulo 24 to keep the hour in range.
 */
function renderForecast(forecastData, timezoneOffset) {
  const grid = document.getElementById("forecast-grid");
  if (!grid) return;

  const unitSymbol = AppState.currentUnit === "metric" ? "°C" : "°F";
  const list = forecastData.list;
  const dailyMap = {};

  for (let i = 0; i < list.length; i++) {
    const entry = list[i];
    // FIX: apply modulo 24 so the hour is always 0–23 regardless of timezone offset
    const localHour = ((entry.dt + timezoneOffset) / 3600) % 24;
    // Build day key in local time by shifting the timestamp
    const localDate = new Date((entry.dt + timezoneOffset) * 1000);
    const dayKey = localDate.toISOString().split("T")[0];

    if (!dailyMap[dayKey]) {
      dailyMap[dayKey] = entry;
    }
    // Prefer midday (11:00–14:00 local time)
    if (localHour >= 11 && localHour <= 14) {
      dailyMap[dayKey] = entry;
    }
  }

  const days = Object.values(dailyMap).slice(0, CONFIG.FORECAST_DAYS);
  let html = "";

  days.forEach(function (day) {
    const temp    = Math.round(day.main.temp);
    const tempMin = Math.round(day.main.temp_min);
    const tempMax = Math.round(day.main.temp_max);
    const icon    = WeatherAPI.getIconUrl(day.weather[0].icon, "2x");
    const desc    = Helpers.titleCase(day.weather[0].description);
    const dayName = Helpers.getDayName(day.dt);
    const emoji   = Helpers.getWeatherEmoji(day.weather[0].id);

    html += `
      <div class="forecast-card">
        <p class="fc-day">${dayName}</p>
        <img class="fc-icon" src="${icon}" alt="${desc}" />
        <p class="fc-emoji">${emoji}</p>
        <p class="fc-temp">${temp}${unitSymbol}</p>
        <p class="fc-range">${tempMin}° / ${tempMax}°</p>
        <p class="fc-desc">${desc}</p>
        <div class="fc-humidity">💧 ${day.main.humidity}%</div>
      </div>
    `;
  });

  grid.innerHTML = html;
}

// ── Render: Hourly Forecast ───────────────────────────────────
function renderHourly(forecastData, timezoneOffset) {
  const container = document.getElementById("hourly-scroll");
  if (!container) return;

  const unitSymbol = AppState.currentUnit === "metric" ? "°C" : "°F";
  const entries    = forecastData.list.slice(0, 8);
  let html = "";

  entries.forEach(function (entry) {
    const time  = Helpers.formatTime(entry.dt, timezoneOffset);
    const temp  = Math.round(entry.main.temp);
    const icon  = WeatherAPI.getIconUrl(entry.weather[0].icon, "2x");
    const desc  = Helpers.titleCase(entry.weather[0].description);
    const rain  = entry.pop ? `${Math.round(entry.pop * 100)}%` : "0%";

    html += `
      <div class="hourly-card">
        <p class="hc-time">${time}</p>
        <img class="hc-icon" src="${icon}" alt="${desc}" />
        <p class="hc-temp">${temp}${unitSymbol}</p>
        <p class="hc-rain">🌧 ${rain}</p>
      </div>
    `;
  });

  container.innerHTML = html;
}

// ── Render: JSON Viewer ───────────────────────────────────────
function renderJsonViewer(data) {
  const box = document.getElementById("json-box");
  if (!box) return;
  box.textContent = JSON.stringify(data.current, null, 2);
}

function toggleJson() {
  const box = document.getElementById("json-box");
  if (!box) return;
  box.classList.toggle("hidden");
}

// ── Unit Toggle ───────────────────────────────────────────────
function toggleUnit(unit) {
  const isMetric = unit === "C";
  AppState.currentUnit = isMetric ? "metric" : "imperial";

  document.getElementById("btn-celsius").classList.toggle("active", isMetric);
  document.getElementById("btn-fahrenheit").classList.toggle("active", !isMetric);

  if (AppState.currentCity) {
    fetchAndRender(AppState.currentCity);
  }
}

// ── Sky Background Update ─────────────────────────────────────
function updateSkyBackground(conditionId, dt, sys) {
  const body  = document.body;
  const isDay = dt >= sys.sunrise && dt <= sys.sunset;

  body.className = body.className.replace(/sky-\w+/g, "").trim();
  const skyClass = Helpers.getSkyClass(conditionId, isDay);
  body.classList.add(skyClass);
}