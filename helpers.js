/**
 * helpers.js
 * ─────────────────────────────────────────────────────────────
 * Pure utility functions used throughout the dashboard.
 * No API calls here — just data formatting and DOM helpers.
 *
 * Concepts from your notes used here:
 *  - JavaScript functions (lesson 8 notes)
 *  - String manipulation
 *  - Date objects
 *  - Conditional (if/else) statements
 *  - DOM manipulation with getElementById (lesson 8 notes)
 * ─────────────────────────────────────────────────────────────
 */

const Helpers = {

  /**
   * Converts Unix timestamp to a readable time string.
   * @param {number} unixTimestamp - Seconds since epoch
   * @param {number} timezoneOffset - Offset in seconds from UTC
   * @returns {string} e.g. "06:32 AM"
   */
  formatTime(unixTimestamp, timezoneOffset = 0) {
    const date = new Date((unixTimestamp + timezoneOffset) * 1000);
    let hours = date.getUTCHours();
    const minutes = date.getUTCMinutes().toString().padStart(2, "0");
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;
    return `${hours}:${minutes} ${ampm}`;
  },

  /**
   * Converts a Unix timestamp to a short day name.
   * @param {number} unixTimestamp
   * @returns {string} e.g. "Mon", "Tue"
   */
  getDayName(unixTimestamp) {
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const date = new Date(unixTimestamp * 1000);
    return days[date.getDay()];
  },

  /**
   * Formats a full date string.
   * @param {number} unixTimestamp
   * @returns {string} e.g. "Sunday, 17 May 2026"
   */
  formatDate(unixTimestamp) {
    const date = new Date(unixTimestamp * 1000);
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  },

  /**
   * Converts wind speed and direction to a human-readable string.
   * FIX: deg can be undefined when wind is calm — guard with a null check.
   * @param {number} speed - m/s (metric) or mph (imperial)
   * @param {number|undefined} deg - Wind direction in degrees
   * @param {string} unit - "metric" or "imperial"
   * @returns {string} e.g. "12 m/s NW"
   */
  formatWind(speed, deg, unit) {
    const directions = ["N","NE","E","SE","S","SW","W","NW"];
    // deg is absent from the API when wind speed is 0 — default to 0
    const safeDeg = (deg != null && !isNaN(deg)) ? deg : 0;
    const index = Math.round(safeDeg / 45) % 8;
    const dir = directions[index];
    const unitLabel = unit === "imperial" ? "mph" : "m/s";
    return `${Math.round(speed)} ${unitLabel} ${dir}`;
  },

  /**
   * Converts temperature between Celsius and Fahrenheit.
   * @param {number} value
   * @param {string} from - "metric" | "imperial"
   * @param {string} to   - "metric" | "imperial"
   * @returns {number}
   */
  convertTemp(value, from, to) {
    if (from === to) return value;
    if (from === "metric" && to === "imperial") return (value * 9) / 5 + 32;
    return ((value - 32) * 5) / 9;
  },

  /**
   * Returns an emoji based on OpenWeatherMap weather condition ID.
   * @param {number} id
   * @returns {string}
   */
  getWeatherEmoji(id) {
    if (id >= 200 && id < 300) return "⛈️";
    if (id >= 300 && id < 400) return "🌦️";
    if (id >= 500 && id < 600) return "🌧️";
    if (id >= 600 && id < 700) return "❄️";
    if (id >= 700 && id < 800) return "🌫️";
    if (id === 800)             return "☀️";
    if (id === 801)             return "🌤️";
    if (id === 802)             return "⛅";
    if (id >= 803)              return "☁️";
    return "🌡️";
  },

  /**
   * Returns a CSS background class based on weather conditions.
   * @param {number} id
   * @param {boolean} isDay
   * @returns {string}
   */
  getSkyClass(id, isDay) {
    if (id >= 200 && id < 600) return "sky-stormy";
    if (id >= 600 && id < 700) return "sky-snowy";
    if (id >= 700 && id < 800) return "sky-foggy";
    if (id === 800) return isDay ? "sky-sunny" : "sky-night";
    return "sky-cloudy";
  },

  /**
   * Capitalises the first letter of every word.
   * @param {string} str
   * @returns {string}
   */
  titleCase(str) {
    return str.replace(/\b\w/g, (c) => c.toUpperCase());
  },

  /**
   * Calculates dew point using the Magnus formula approximation.
   * FIX: humidity=0 causes Math.log(0)=-Infinity → clamp input to [1, 100].
   * @param {number} tempC
   * @param {number} humidity - 0–100
   * @returns {number} Dew point °C
   */
  calcDewPoint(tempC, humidity) {
    const a = 17.625, b = 243.04;
    const safeHumidity = Math.max(1, Math.min(100, humidity));
    const alpha = (a * tempC) / (b + tempC) + Math.log(safeHumidity / 100);
    return Math.round((b * alpha) / (a - alpha));
  },

  // ── DOM Helpers ────────────────────────────────────────────

  el(id) { return document.getElementById(id); },

  setText(id, text) {
    const element = document.getElementById(id);
    if (element) element.textContent = text;
  },

  toggleVisibility(id, show) {
    const element = document.getElementById(id);
    if (!element) return;
    element.classList.toggle("hidden", !show);
  },

  showError(message) {
    const box = document.getElementById("error-msg");
    if (!box) return;
    box.textContent = `⚠ ${message}`;
    box.classList.remove("hidden");
    setTimeout(() => box.classList.add("hidden"), 6000);
  },

  startClock() {
    function tick() {
      const now = new Date();
      const timeStr = now.toLocaleTimeString("en-US", {
        hour: "2-digit", minute: "2-digit", second: "2-digit",
      });
      const el = document.getElementById("current-time");
      if (el) el.textContent = timeStr;
    }
    tick();
    setInterval(tick, 1000);
  },
};