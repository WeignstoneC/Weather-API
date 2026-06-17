/**
 * api.js
 * ─────────────────────────────────────────────────────────────
 * Handles all communication with the OpenWeatherMap API.
 * Uses the Fetch API, returns parsed JSON, and handles errors.
 *
 * Concepts from your notes used here:
 *  - fetch() API (lesson 10 notes)
 *  - JSON.parse() / response.json() (lesson 10 notes)
 *  - async/await (modern JS for cleaner async code)
 *  - try/catch error handling
 *  - HTTP status codes (200, 404, 401 etc.)
 * ─────────────────────────────────────────────────────────────
 */

const WeatherAPI = {

  /**
   * Internal helper: fetch with a timeout using AbortController.
   * FIX: CONFIG.TIMEOUT_MS was defined but never used — wired up here.
   * @param {string} url
   * @returns {Response}
   */
  async _fetchWithTimeout(url) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), CONFIG.TIMEOUT_MS);
    try {
      const response = await fetch(url, { signal: controller.signal });
      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      clearTimeout(timeoutId);
      if (error.name === "AbortError") {
        throw new Error("Request timed out. Please try again.");
      }
      throw error;
    }
  },

  /**
   * Fetches current weather for a given city name.
   * API endpoint: GET /weather?q={city}&appid={key}&units=metric
   *
   * @param {string} city - City name e.g. "Nairobi"
   * @param {string} units - "metric" (°C) or "imperial" (°F)
   * @returns {Object} Parsed JSON weather data
   */
  async getCurrentWeather(city, units = "metric") {
    const url = `${CONFIG.BASE_URL}/weather?q=${encodeURIComponent(city)}&appid=${CONFIG.API_KEY}&units=${units}`;

    try {
      const response = await this._fetchWithTimeout(url);
      const data = await response.json();

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("Invalid API key. Please check config.js and ensure your key is activated.");
        }
        if (response.status === 404) {
          throw new Error(`City "${city}" not found. Please check the spelling.`);
        }
        if (response.status === 429) {
          throw new Error("Too many requests. Please wait a moment and try again.");
        }
        throw new Error(data.message || `Server error: ${response.status}`);
      }

      return data;

    } catch (error) {
      if (error.name === "TypeError") {
        throw new Error("Network error. Please check your internet connection.");
      }
      throw error;
    }
  },

  /**
   * Fetches 5-day forecast (every 3 hours = 40 data points).
   * API endpoint: GET /forecast?q={city}&appid={key}&units=metric
   *
   * @param {string} city - City name
   * @param {string} units - "metric" or "imperial"
   * @returns {Object} Parsed JSON forecast data
   */
  async getForecast(city, units = "metric") {
    const url = `${CONFIG.BASE_URL}/forecast?q=${encodeURIComponent(city)}&appid=${CONFIG.API_KEY}&units=${units}`;

    try {
      const response = await this._fetchWithTimeout(url);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `Forecast error: ${response.status}`);
      }

      return data;

    } catch (error) {
      if (error.name === "TypeError") {
        throw new Error("Network error fetching forecast data.");
      }
      throw error;
    }
  },

  /**
   * Fetches both current weather AND forecast in parallel.
   * Uses Promise.all() so both requests run simultaneously (faster).
   *
   * @param {string} city - City name
   * @param {string} units - "metric" or "imperial"
   * @returns {{ current: Object, forecast: Object }}
   */
  async getAllWeatherData(city, units = "metric") {
    const [current, forecast] = await Promise.all([
      this.getCurrentWeather(city, units),
      this.getForecast(city, units),
    ]);
    return { current, forecast };
  },

  /**
   * Builds the icon image URL from an icon code.
   * @param {string} iconCode - e.g. "01d"
   * @param {string} size - "2x" or "4x"
   * @returns {string} Full icon URL
   */
  getIconUrl(iconCode, size = "2x") {
    return `${CONFIG.ICON_URL}/${iconCode}@${size}.png`;
  },
};