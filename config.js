/**
 * config.js
 * ─────────────────────────────────────────────────────────────
 * Central configuration file for the SkyCast Weather Dashboard.
 *
 * HOW TO GET YOUR FREE API KEY:
 * 1. Go to https://openweathermap.org/
 * 2. Click "Sign Up" and create a free account
 * 3. Go to your profile → "My API Keys"
 * 4. Copy your key and paste it below replacing "YOUR_API_KEY_HERE"
 * 5. Note: New keys may take up to 2 hours to activate
 *
 * FREE TIER INCLUDES:
 *  - Current weather data
 *  - 5-day / 3-hour forecast
 *  - 1,000,000 calls/month free
 * ─────────────────────────────────────────────────────────────
 */

const CONFIG = {
  // ── Replace this with your real OpenWeatherMap API key ──
  API_KEY: "57ec4155c19324ef6a4811d6945cac9a",

  // Base URLs for OpenWeatherMap API endpoints
  BASE_URL: "https://api.openweathermap.org/data/2.5",
  ICON_URL: "https://openweathermap.org/img/wn",

  // Default city shown on first load (optional)
  DEFAULT_CITY: "",

  // How many forecast days to show
  FORECAST_DAYS: 5,

  // Request timeout in milliseconds
  TIMEOUT_MS: 8000,
};

// Freeze so it can't be accidentally modified at runtime
Object.freeze(CONFIG);