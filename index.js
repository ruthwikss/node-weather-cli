// index.js
// Usage: node index.js "City Name"

const args = process.argv.slice(2);
if (args.length === 0) {
  console.error('Usage: node index.js "City Name"');
  process.exit(1);
}
const cityQuery = args.join(' ');

// small mapping of Open-Meteo weather codes to human text (common ones)
const weatherCodeMap = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Light snow',
  73: 'Moderate snow',
  75: 'Heavy snow',
  80: 'Rain showers: slight',
  81: 'Rain showers: moderate',
  82: 'Rain showers: violent',
  95: 'Thunderstorm',
  96: 'Thunderstorm with slight hail',
  99: 'Thunderstorm with heavy hail'
};

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} ${res.statusText} — ${txt}`);
  }
  return res.json();
}

async function main() {
  try {
    // 1) Geocoding: get lat/lon from city name
    // Open-Meteo's geocoding endpoint
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityQuery)}&count=1`;
    const geoData = await fetchJson(geoUrl);

    if (!geoData.results || geoData.results.length === 0) {
      console.error(`City not found: "${cityQuery}". Try a different name or be more specific.`);
      process.exit(2);
    }

    const place = geoData.results[0];
    const lat = place.latitude;
    const lon = place.longitude;
    const resolvedName = place.name + (place.admin1 ? `, ${place.admin1}` : '') + (place.country ? `, ${place.country}` : '');

    // 2) Forecast: request current weather
    // Open-Meteo forecast endpoint; timezone=auto gives times localized
    const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&timezone=auto`;
    const forecastData = await fetchJson(forecastUrl);

    if (!forecastData.current_weather) {
      console.error('Could not retrieve current weather data.');
      process.exit(3);
    }

    const cw = forecastData.current_weather;
    const tempC = cw.temperature;
    const windKph = cw.windspeed; // docs: km/h
    const code = cw.weathercode;
    const desc = weatherCodeMap[code] || `Weather code ${code}`;

    console.log(`Weather in ${resolvedName}: ${tempC}°C, ${desc} (wind ${windKph} km/h)`);
  } catch (err) {
    console.error('Error:', err.message || err);
    process.exit(1);
  }
}

main();
