// --- Globe setup ---
const globe = Globe()
  .globeImageUrl('//unpkg.com/three-globe/example/img/earth-blue-marble.jpg')
  .bumpImageUrl('//unpkg.com/three-globe/example/img/earth-topology.png')
  // Solid sky blue background:
  .backgroundColor('#b3e0ff') // sky blue
  (document.getElementById('globe'));

globe.pointOfView({ lat: 3.848, lng: 11.502, altitude: 2 });

// click on globe to update coords
globe.onGlobeClick(async ({ lat, lng }) => {
  globe.pointOfView({ lat, lng, altitude: 2 }, 1000);
  const weather = await getWeather(lat, lng);
  const w = weather.current_weather;
  const { icon, desc } = getWeatherIconAndDesc(w.weathercode);
  document.getElementById('current').querySelector('.card-content').innerHTML =
    `<div style="font-size:2em">${icon}</div>
    <div>${desc}</div>
    <div>${w.temperature}°C</div>
    <div>Wind: ${w.windspeed} km/h</div>`;
});

// --- helper functions ---
function formatDate(d) {
  return new Date(d).toISOString().split("T")[0];
}
function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

// --- weather fetcher ---
async function getWeather(lat, lon) {
  // Example with Open-Meteo (no API key needed)
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`;
  const res = await fetch(url);
  return await res.json();
}

// Helper to fetch weather for a specific date
async function getWeatherForDate(lat, lon, date) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&start_date=${date}&end_date=${date}&hourly=temperature_2m,weathercode,windspeed_10m`;
  const res = await fetch(url);
  return await res.json();
}

// helper for average + sum
function avg(arr) {
  return arr.reduce((a,b) => a+b, 0) / arr.length;
}
function sum(arr) {
  return arr.reduce((a,b) => a+b, 0);
}

function getWeatherIconAndDesc(code) {
  // Open-Meteo weather codes: https://open-meteo.com/en/docs
  const map = {
    0: { icon: "☀️", desc: "Clear sky" },
    1: { icon: "🌤️", desc: "Mainly clear" },
    2: { icon: "⛅", desc: "Partly cloudy" },
    3: { icon: "☁️", desc: "Overcast" },
    45: { icon: "🌫️", desc: "Fog" },
    48: { icon: "🌫️", desc: "Depositing rime fog" },
    51: { icon: "🌦️", desc: "Light drizzle" },
    53: { icon: "🌦️", desc: "Drizzle" },
    55: { icon: "🌦️", desc: "Dense drizzle" },
    56: { icon: "🌧️", desc: "Freezing drizzle" },
    57: { icon: "🌧️", desc: "Dense freezing drizzle" },
    61: { icon: "🌦️", desc: "Slight rain" },
    63: { icon: "🌧️", desc: "Rain" },
    65: { icon: "🌧️", desc: "Heavy rain" },
    66: { icon: "🌧️", desc: "Freezing rain" },
    67: { icon: "🌧️", desc: "Heavy freezing rain" },
    71: { icon: "🌨️", desc: "Slight snow fall" },
    73: { icon: "🌨️", desc: "Snow fall" },
    75: { icon: "🌨️", desc: "Heavy snow fall" },
    77: { icon: "🌨️", desc: "Snow grains" },
    80: { icon: "🌦️", desc: "Slight rain showers" },
    81: { icon: "🌧️", desc: "Rain showers" },
    82: { icon: "🌧️", desc: "Violent rain showers" },
    85: { icon: "🌨️", desc: "Slight snow showers" },
    86: { icon: "🌨️", desc: "Heavy snow showers" },
    95: { icon: "⛈️", desc: "Thunderstorm" },
    96: { icon: "⛈️", desc: "Thunderstorm with hail" },
    99: { icon: "⛈️", desc: "Thunderstorm with heavy hail" }
  };
  return map[code] || { icon: "❓", desc: "Unknown" };
}

// --- initial setup ---
document.getElementById('date').value = formatDate(new Date());
document.getElementById('getWeather').onclick = async function() {
  const location = document.getElementById('location').value;
  const selectedDate = document.getElementById('date').value;
  const yesterdayDate = formatDate(addDays(selectedDate, -1));
  try {
    const coords = await getCoordinatesFromLocation(location);
    globe.pointOfView({ lat: Number(coords.lat), lng: Number(coords.lon), altitude: 2 }, 1000);

    // 1. Current weather
    const weatherCurrent = await getWeather(coords.lat, coords.lon);
    const wCurrent = weatherCurrent.current_weather;
    const { icon: iconC, desc: descC } = getWeatherIconAndDesc(wCurrent.weathercode);
    document.getElementById('current').querySelector('.card-content').innerHTML =
      `<div style="font-size:2em">${iconC}</div>
      <div>${descC}</div>
      <div>${wCurrent.temperature}°C</div>
      <div>Wind: ${wCurrent.windspeed} km/h</div>`;

    // 2. Yesterday's weather
    const weatherYesterday = await getWeatherForDate(coords.lat, coords.lon, yesterdayDate);
    if (weatherYesterday.hourly) {
      const temps = weatherYesterday.hourly.temperature_2m;
      const codes = weatherYesterday.hourly.weathercode;
      const winds = weatherYesterday.hourly.windspeed_10m;
      const avgTemp = Math.round(avg(temps));
      const mainCode = codes[Math.floor(codes.length/2)];
      const avgWind = Math.round(avg(winds));
      const { icon: iconY, desc: descY } = getWeatherIconAndDesc(mainCode);
      document.getElementById('yesterday').querySelector('.card-content').innerHTML =
        `<div style="font-size:2em">${iconY}</div>
        <div>${descY}</div>
        <div>${avgTemp}°C</div>
        <div>Wind: ${avgWind} km/h</div>`;
    } else {
      document.getElementById('yesterday').textContent = "No data for yesterday";
    }

    // 3. Selected date weather
    const weatherSelected = await getWeatherForDate(coords.lat, coords.lon, selectedDate);
    if (weatherSelected.hourly) {
      const temps = weatherSelected.hourly.temperature_2m;
      const codes = weatherSelected.hourly.weathercode;
      const winds = weatherSelected.hourly.windspeed_10m;
      const avgTemp = Math.round(avg(temps));
      const mainCode = codes[Math.floor(codes.length/2)];
      const avgWind = Math.round(avg(winds));
      const { icon: iconS, desc: descS } = getWeatherIconAndDesc(mainCode);
      document.getElementById('selected').querySelector('.card-content').innerHTML =
        `<div style="font-size:2em">${iconS}</div>
        <div>${descS}</div>
        <div>${avgTemp}°C</div>
        <div>Wind: ${avgWind} km/h</div>`;
    } else {
      document.getElementById('selected').textContent = "No data for selected date";
    }
  } catch (e) {
    document.getElementById('current').textContent = 'Error: ' + e.message;
    document.getElementById('yesterday').textContent = '';
    document.getElementById('selected').textContent = '';
  }
};
// fetch default weather on load
getWeather(3.848, 11.502, document.getElementById('date').value);

// --- geocoding ---
async function getCoordinatesFromLocation(location) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(location)}`;
  const res = await fetch(url);
  const data = await res.json();
  if (data.length === 0) throw new Error('Location not found');
  return {
    lat: data[0].lat,
    lon: data[0].lon
  };
}

// Color countries and seas
fetch('https://raw.githubusercontent.com/holtzy/D3-graph-gallery/master/DATA/world.geojson')
  .then(res => res.json())
  .then(countries => {
    globe
      .polygonsData(countries.features)
      .polygonCapColor(feat =>
        feat.properties.ISO_A2 === 'AQ' ? 'rgba(48, 175, 207, 0.93)' : // Antarctica light blue
        'rgba(34,139,34,0.7)' // Continents greenish
      )
      .polygonSideColor(() => 'rgba(0,100,0,0.15)')
      .polygonStrokeColor(() => '#111')
      .polygonLabel(feat => `
        <b>${feat.properties.name || feat.properties.ADMIN || 'Unknown'}</b>
      `)
      .onPolygonHover(hoverD => globe
        .polygonAltitude(d => d === hoverD ? 0.12 : 0.06)
      );
  });
