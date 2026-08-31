/**
 * Configuration & Constants
 * Replace 'YOUR_OPENWEATHERMAP_API_KEY' with a valid key from openweathermap.org
 */
const API_KEY = '808e882c2d39595ec18dcf6ef5163553';
const BASE_URL = 'https://api.openweathermap.org/data/2.5/weather';

/**
 * DOM Element References
 */
const elements = {
  searchForm: document.getElementById('search-form'),
  cityInput: document.getElementById('city-input'),
  weatherCard: document.getElementById('weather-card'),
  errorMessage: document.getElementById('error-message'),
  errorText: document.getElementById('error-text'),
  loader: document.getElementById('loader'),
  cityName: document.getElementById('city-name'),
  countryCode: document.getElementById('country-code'),
  weatherIcon: document.getElementById('weather-icon'),
  weatherCondition: document.getElementById('weather-condition'),
  temperature: document.getElementById('temperature'),
  humidity: document.getElementById('humidity'),
  windSpeed: document.getElementById('wind-speed'),
  feelsLike: document.getElementById('feels-like'),
  body: document.body,
};

/**
 * Weather Condition Dictionary
 * Maps OpenWeatherMap 'main' condition groups to visual emojis and CSS themes
 */
const WEATHER_STATE_MAP = {
  Clear: { icon: '☀️', theme: 'theme-clear' },
  Clouds: { icon: '☁️', theme: 'theme-clouds' },
  Rain: { icon: '🌧️', theme: 'theme-rain' },
  Drizzle: { icon: '🌦️', theme: 'theme-rain' },
  Thunderstorm: { icon: '⛈️', theme: 'theme-thunderstorm' },
  Snow: { icon: '❄️', theme: 'theme-snow' },
  Mist: { icon: '🌫️', theme: 'theme-mist' },
  Fog: { icon: '🌫️', theme: 'theme-mist' },
  Haze: { icon: '🌫️', theme: 'theme-mist' },
  Dust: { icon: '💨', theme: 'theme-mist' },
};

/**
 * Updates UI application state (Loading, Error, Display)
 */
function setUIState(state, message = '') {
  elements.loader.classList.toggle('hidden', state !== 'loading');
  elements.errorMessage.classList.toggle('hidden', state !== 'error');
  elements.weatherCard.classList.toggle('hidden', state !== 'success');

  if (state === 'error') {
    elements.errorText.textContent = message;
  }
}

/**
 * Network Controller: Fetch weather by City Query String
 */
async function fetchWeatherByCity(cityName) {
  const url = `${BASE_URL}?q=${encodeURIComponent(cityName)}&appid=${API_KEY}&units=metric`;
  await requestWeatherData(url);
}

/**
 * Network Controller: Fetch weather by Latitude & Longitude coordinates
 */
async function fetchWeatherByCoords(lat, lon) {
  const url = `${BASE_URL}?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;
  await requestWeatherData(url);
}

/**
 * Core Network Logic & Error Boundary
 */
async function requestWeatherData(endpoint) {
  try {
    setUIState('loading');

    const response = await fetch(endpoint);

    // Explicitly check HTTP Status codes (fetch does not throw on 404/500)
    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('City not found. Please verify the name and try again.');
      } else if (response.status === 401) {
        throw new Error('Invalid API Key. Please supply an active OpenWeatherMap key.');
      } else {
        throw new Error(`Server returned status code: ${response.status}`);
      }
    }

    // Parse the JSON payload
    const data = await response.json();

    // Bind and render data to DOM
    renderWeatherData(data);
    setUIState('success');
  } catch (error) {
    console.error('Weather Data Fetch Error:', error);
    setUIState('error', error.message || 'An unexpected network error occurred.');
  }
}

/**
 * DOM Manipulation: Extracts payload data and writes to the UI
 */
function renderWeatherData(payload) {
  // Destructure response payload
  const {
    name,
    sys: { country },
    main: { temp, humidity, feels_like },
    weather,
    wind: { speed },
  } = payload;

  const [primaryWeather] = weather;
  const condition = primaryWeather.main;

  // Update inner text values
  elements.cityName.textContent = name;
  elements.countryCode.textContent = country;
  elements.temperature.textContent = Math.round(temp);
  elements.feelsLike.textContent = `${Math.round(feels_like)}°C`;
  elements.humidity.textContent = `${humidity}%`;
  elements.windSpeed.textContent = `${speed.toFixed(1)} m/s`;
  elements.weatherCondition.textContent = primaryWeather.description;

  // Apply contextual icons and background styling
  applyVisualTheme(condition);
}

/**
 * Dynamically switches classes on the <body> and updates UI icons
 */
function applyVisualTheme(condition) {
  const weatherConfig = WEATHER_STATE_MAP[condition] || { icon: '🌤️', theme: 'theme-default' };

  // Update Icon
  elements.weatherIcon.textContent = weatherConfig.icon;

  // Clean previous theme classes and apply the active one
  elements.body.className = '';
  elements.body.classList.add(weatherConfig.theme);
}

/**
 * Handles Form Submission Event
 */
function handleSearch(event) {
  event.preventDefault(); // Prevent standard HTTP page refresh
  const query = elements.cityInput.value.trim();

  if (!query) {
    setUIState('error', 'Please enter a valid city name before searching.');
    return;
  }

  fetchWeatherByCity(query);
  elements.cityInput.value = '';
}

/**
 * Browser Geolocation Pipeline
 */
function initializeGeolocation() {
  if (!navigator.geolocation) {
    // Geolocation API unsupported by browser client
    fetchWeatherByCity('Pakistan'); // Graceful fallback
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const { latitude, longitude } = position.coords;
      fetchWeatherByCoords(latitude, longitude);
    },
    (error) => {
      console.warn(`Geolocation error (${error.code}): ${error.message}`);
      // Permission denied or timeout: fall back gracefully to a default city
      fetchWeatherByCity('Pakistan');
    },
    {
      enableHighAccuracy: false,
      timeout: 8000,
      maximumAge: 60000,
    }
  );
}

/**
 * Application Entrypoint
 */
document.addEventListener('DOMContentLoaded', () => {
  elements.searchForm.addEventListener('submit', handleSearch);
  initializeGeolocation();
});