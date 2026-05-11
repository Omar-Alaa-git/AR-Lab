// Configuration
const CONFIG = {
    // Using Open-Meteo API (free, no API key required)
    // Alternative: You can use OpenWeatherMap by signing up at https://openweathermap.org/api
    GEOCODING_API: 'https://geocoding-api.open-meteo.com/v1/search',
    WEATHER_API: 'https://api.open-meteo.com/v1/forecast',
};

// DOM Elements
const cityInput = document.getElementById('cityInput');
const searchBtn = document.getElementById('searchBtn');
const geoBtn = document.getElementById('geoBtn');
const loading = document.getElementById('loading');
const errorMsg = document.getElementById('errorMsg');
const weatherContent = document.getElementById('weatherContent');
const defaultMsg = document.getElementById('defaultMsg');

// Current weather elements
const cityName = document.getElementById('cityName');
const temperature = document.getElementById('temperature');
const weatherIcon = document.getElementById('weatherIcon');
const weatherDescription = document.getElementById('weatherDescription');
const feelsLike = document.getElementById('feelsLike');
const humidity = document.getElementById('humidity');
const windSpeed = document.getElementById('windSpeed');
const pressure = document.getElementById('pressure');
const visibility = document.getElementById('visibility');

// Container elements
const forecastContainer = document.getElementById('forecastContainer');
const hourlyContainer = document.getElementById('hourlyContainer');

// Weather code to icon mapping
const weatherCodes = {
    0: '☀️', 1: '🌤️', 2: '⛅', 3: '☁️',
    45: '🌫️', 48: '🌫️',
    51: '🌧️', 53: '🌧️', 55: '🌧️',
    61: '🌧️', 63: '⛈️', 65: '⛈️',
    71: '❄️', 73: '❄️', 75: '❄️', 77: '❄️',
    80: '🌧️', 81: '⛈️', 82: '⛈️',
    85: '❄️', 86: '❄️',
    95: '⛈️', 96: '⛈️', 99: '⛈️'
};

const weatherDescriptions = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Foggy',
    48: 'Depositing rime fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    71: 'Slight snow',
    73: 'Moderate snow',
    75: 'Heavy snow',
    77: 'Snow grains',
    80: 'Slight rain showers',
    81: 'Moderate rain showers',
    82: 'Violent rain showers',
    85: 'Slight snow showers',
    86: 'Heavy snow showers',
    95: 'Thunderstorm',
    96: 'Thunderstorm with slight hail',
    99: 'Thunderstorm with heavy hail'
};

// Event Listeners
searchBtn.addEventListener('click', handleSearch);
cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleSearch();
});
geoBtn.addEventListener('click', handleGeolocation);

// Search handler
async function handleSearch() {
    const city = cityInput.value.trim();
    if (!city) {
        showError('Please enter a city name');
        return;
    }
    
    const coordinates = await geocodeCity(city);
    if (coordinates) {
        await fetchWeather(coordinates.lat, coordinates.lon, city);
    }
}

// Geolocation handler
function handleGeolocation() {
    if (!navigator.geolocation) {
        showError('Geolocation is not supported by your browser');
        return;
    }

    showLoading(true);
    navigator.geolocation.getCurrentPosition(
        async (position) => {
            const { latitude, longitude } = position.coords;
            const cityName = await getReverseGeocoding(latitude, longitude);
            await fetchWeather(latitude, longitude, cityName || 'Your Location');
        },
        (error) => {
            showLoading(false);
            showError('Unable to get your location. Please check permissions.');
            console.error('Geolocation error:', error);
        }
    );
}

// Geocode city name to coordinates
async function geocodeCity(city) {
    try {
        showLoading(true);
        const response = await fetch(`${CONFIG.GEOCODING_API}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
        
        if (!response.ok) throw new Error('Geocoding failed');
        
        const data = await response.json();
        
        if (!data.results || data.results.length === 0) {
            showError(`City "${city}" not found. Please try another name.`);
            showLoading(false);
            return null;
        }

        const result = data.results[0];
        return {
            lat: result.latitude,
            lon: result.longitude,
            name: result.name,
            country: result.country
        };
    } catch (error) {
        showError('Error searching for city. Please try again.');
        console.error('Geocoding error:', error);
        showLoading(false);
        return null;
    }
}

// Reverse geocoding to get city name from coordinates
async function getReverseGeocoding(lat, lon) {
    try {
        const response = await fetch(`${CONFIG.GEOCODING_API}?latitude=${lat}&longitude=${lon}&language=en&format=json`);
        const data = await response.json();
        
        if (data.results && data.results.length > 0) {
            return data.results[0].name;
        }
        return null;
    } catch (error) {
        console.error('Reverse geocoding error:', error);
        return null;
    }
}

// Fetch weather data
async function fetchWeather(lat, lon, cityDisplayName) {
    try {
        showLoading(true);
        
        const response = await fetch(
            `${CONFIG.WEATHER_API}?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,pressure_msl,visibility&hourly=temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,humidity_2m_max&temperature_unit=celsius&wind_speed_unit=kmh&timezone=auto`
        );

        if (!response.ok) throw new Error('Weather fetch failed');

        const data = await response.json();
        displayWeather(data, cityDisplayName);
        showLoading(false);
    } catch (error) {
        showLoading(false);
        showError('Error fetching weather data. Please try again.');
        console.error('Weather fetch error:', error);
    }
}

// Display weather data
function displayWeather(data, cityDisplayName) {
    const current = data.current;
    const hourly = data.hourly;
    const daily = data.daily;

    // Update current weather
    cityName.textContent = cityDisplayName;
    temperature.textContent = `${Math.round(current.temperature_2m)}°C`;
    
    const weatherCode = current.weather_code;
    weatherIcon.textContent = weatherCodes[weatherCode] || '🌤️';
    weatherDescription.textContent = weatherDescriptions[weatherCode] || 'Unknown';
    feelsLike.textContent = `Feels like ${Math.round(current.apparent_temperature)}°C`;
    
    humidity.textContent = `${current.relative_humidity_2m}%`;
    windSpeed.textContent = `${current.wind_speed_10m} km/h`;
    pressure.textContent = `${current.pressure_msl} hPa`;
    visibility.textContent = `${(current.visibility / 1000).toFixed(1)} km`;

    // Display 5-day forecast
    displayForecast(daily);

    // Display hourly forecast
    displayHourly(hourly);

    // Show weather content
    weatherContent.classList.remove('hidden');
    defaultMsg.classList.add('hidden');
    errorMsg.classList.add('hidden');
}

// Display 5-day forecast
function displayForecast(daily) {
    forecastContainer.innerHTML = '';
    
    const today = new Date();
    for (let i = 1; i < Math.min(6, daily.time.length); i++) {
        const date = new Date(daily.time[i]);
        const weatherCode = daily.weather_code[i];
        const maxTemp = daily.temperature_2m_max[i];
        const minTemp = daily.temperature_2m_min[i];

        const card = document.createElement('div');
        card.className = 'forecast-card';
        card.innerHTML = `
            <div class="date">${formatDate(date)}</div>
            <div class="icon">${weatherCodes[weatherCode] || '🌤️'}</div>
            <div class="temp">${Math.round(maxTemp)}°</div>
            <div class="temp" style="font-size: 0.9em; color: #7f8c8d;">${Math.round(minTemp)}°</div>
            <div class="description">${weatherDescriptions[weatherCode] || 'Unknown'}</div>
        `;
        forecastContainer.appendChild(card);
    }
}

// Display hourly forecast
function displayHourly(hourly) {
    hourlyContainer.innerHTML = '';
    
    const now = new Date();
    const currentHour = now.getHours();
    const startIndex = now.getMinutes() < 30 ? currentHour : currentHour + 1;

    for (let i = 0; i < Math.min(24, hourly.time.length - startIndex); i++) {
        const index = startIndex + i;
        if (index >= hourly.time.length) break;

        const time = new Date(hourly.time[index]);
        const weatherCode = hourly.weather_code[index];
        const temp = hourly.temperature_2m[index];
        const humidity = hourly.relative_humidity_2m[index];

        const card = document.createElement('div');
        card.className = 'hourly-card';
        card.innerHTML = `
            <div class="time">${time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</div>
            <div class="icon">${weatherCodes[weatherCode] || '🌤️'}</div>
            <div class="temp">${Math.round(temp)}°C</div>
            <div class="humidity">💧 ${humidity}%</div>
        `;
        hourlyContainer.appendChild(card);
    }
}

// Utility functions
function formatDate(date) {
    const options = { weekday: 'short', month: 'short', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
}

function showLoading(show) {
    if (show) {
        loading.classList.remove('hidden');
        weatherContent.classList.add('hidden');
        defaultMsg.classList.add('hidden');
        errorMsg.classList.add('hidden');
    } else {
        loading.classList.add('hidden');
    }
}

function showError(message) {
    errorMsg.textContent = message;
    errorMsg.classList.remove('hidden');
    weatherContent.classList.add('hidden');
    defaultMsg.classList.add('hidden');
    loading.classList.add('hidden');
}

// Initialize
window.addEventListener('load', () => {
    // Show default message on load
    defaultMsg.classList.remove('hidden');
    weatherContent.classList.add('hidden');
    
    // Try to auto-load weather for user's location if they allow
    // Uncomment the line below to enable auto-geolocation on page load
    // handleGeolocation();
});
