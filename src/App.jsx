import { useState } from "react";
import {
  Search,
  MapPin,
  Cloud,
  Sun,
  CloudSun,
  CloudRain,
  CloudSnow,
  CloudLightning,
  Wind,
  Droplets,
  Thermometer,
  Eye,
  LoaderCircle,
} from "lucide-react";
import "./App.css";

const getWeather = (code) => {
  if (code === 0) return { label: "Clear sky", Icon: Sun };
  if ([1, 2].includes(code)) return { label: "Partly cloudy", Icon: CloudSun };
  if (code === 3) return { label: "Overcast", Icon: Cloud };
  if ([45, 48].includes(code)) return { label: "Foggy", Icon: Cloud };
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code))
    return { label: "Rainy", Icon: CloudRain };
  if ([71, 73, 75, 77, 85, 86].includes(code))
    return { label: "Snowy", Icon: CloudSnow };
  if ([95, 96, 99].includes(code))
    return { label: "Thunderstorm", Icon: CloudLightning };

  return { label: "Unknown", Icon: Cloud };
};

function App() {
  const [city, setCity] = useState("");
  const [place, setPlace] = useState("Addis Ababa");
  const [weather, setWeather] = useState(null);
  const [hourly, setHourly] = useState([]);
  const [unit, setUnit] = useState("C");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const temperature = (value) =>
    unit === "C" ? value : (value * 9) / 5 + 32;

  const displayTemp = (value) =>
    `${Math.round(temperature(value))}°${unit}`;

  async function loadWeather(latitude, longitude, locationName) {
    setLoading(true);
    setError("");

    try {
      const url = new URL("https://api.open-meteo.com/v1/forecast");

      url.search = new URLSearchParams({
        latitude,
        longitude,
        current:
          "temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,is_day",
        hourly: "temperature_2m,precipitation_probability,weather_code",
        daily: "uv_index_max",
        forecast_days: "2",
        timezone: "auto",
      }).toString();

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error("Unable to retrieve weather data.");
      }

      const data = await response.json();

      setWeather(data);
      setPlace(locationName);

      const currentTime = new Date(data.current.time).getTime();

      const upcoming = data.hourly.time
        .map((time, index) => ({
          time,
          temperature: data.hourly.temperature_2m[index],
          rain: data.hourly.precipitation_probability[index],
          code: data.hourly.weather_code[index],
        }))
        .filter((item) => new Date(item.time).getTime() >= currentTime)
        .slice(0, 6);

      setHourly(upcoming);
    } catch (err) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function searchCity(event) {
    event.preventDefault();

    if (!city.trim()) {
      setError("Please enter a city name.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
          city.trim()
        )}&count=1&language=en&format=json
      `);

      if (!response.ok) {
        throw new Error("City search failed.");
      }

      const data = await response.json();

      if (!data.results?.length) {
        throw new Error("City not found. Try another city.");
      }

      const result = data.results[0];

      await loadWeather(result.latitude, result.longitude, result.name);
      setCity("");
    } catch (err) {
      setError(err.message || "Unable to find that city.");
      setLoading(false);
    }
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setError("Geolocation is not supported by your browser.");
      return;
    }

    setLoading(true);
    setError("");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        await loadWeather(
          position.coords.latitude,
          position.coords.longitude,
          "My Location"
        );
      },
      () => {
        setLoading(false);
        setError("Location access denied. Please allow location access.");
      }
    );
  }

  function getAdvice() {
    if (!weather) return "Search for a city to discover its weather.";

    const current = weather.current;

    if (current.precipitation > 0)
      return "Rain is currently reported. Consider carrying an umbrella.";

    if (current.temperature_2m >= 30)
      return "It's warm outside. Stay hydrated and look for some shade.";

    if (current.temperature_2m <= 10)
      return "It's quite cold. Consider wearing an extra layer.";

    if (current.wind_speed_10m >= 30)
      return "Wind speeds are high. Take care when outdoors.";

    return "Conditions look comfortable. Enjoy your day!";
  }

  const currentInfo = weather
    ? getWeather(weather.current.weather_code)
    : { label: "Waiting for forecast", Icon: CloudSun };

  const CurrentIcon = currentInfo.Icon;

  return (
    <main className="app">
      <header className="topbar">
        <a className="brand" href="/">
          <span className="brand-icon"><Sun size={24} /></span>
          <span>Sky<span>Sense</span></span>
        </a>

        <span className="topbar-label">WEATHER INTELLIGENCE</span>
      </header>

      <section className="hero">
        <div className="hero-text">
          <span className="eyebrow">YOUR WEATHER, UNDERSTOOD</span>
          <h1>See beyond<br />the <span>forecast.</span></h1>
          <p>
            Clear weather information and helpful insights
            to make every day a little easier.
          </p>
        </div>

        <div className="search-panel">
          <form className="search-form" onSubmit={searchCity}>
            <Search size={19} />
            <input
              type="text"
              placeholder="Search any city..."
              value={city}
              onChange={(event) => setCity(event.target.value)}
            />
            <button type="submit" disabled={loading}>
              Search
            </button>
          </form>

          <button className="location-button" onClick={useMyLocation}>
            <MapPin size={16} />
            Use my current location
          </button>
        </div>
      </section>

      {error && <div className="error-message">{error}</div>}

      {loading && (
        <div className="loading">
          <LoaderCircle className="spinner" size={24} />
          <span>Finding your weather...</span>
        </div>
      )}

      {!weather && !loading && (
        <section className="welcome-card">
          <div className="welcome-icon"><CloudSun size={54} /></div>
          <h2>Your weather starts here.</h2>
          <p>Search for a city or use your location to see live weather.</p>
          <button
            className="default-city-button"
            onClick={() => loadWeather(9.03, 38.74, "Addis Ababa")}
          >
            Explore Addis Ababa
          </button>
        </section>
      )}

      {weather && (
        <section className="dashboard">
          <div className="section-heading">
            <div>
              <span className="eyebrow">CURRENT CONDITIONS</span>
              <h2><MapPin size={19} /> {place}</h2>
            </div>

            <div className="unit-toggle">
              <button
                className={unit === "C" ? "active" : ""}
                onClick={() => setUnit("C")}
              >
                °C
              </button>
              <button
                className={unit === "F" ? "active" : ""}
                onClick={() => setUnit("F")}
              >
                °F
              </button>
            </div>
          </div>
          <div className="weather-card">
            <div className="main-weather">
              <div>
                <span className="weather-condition">{currentInfo.label}</span>
                <div className="temperature">
                  {displayTemp(weather.current.temperature_2m)}
                </div>
                <p>
                  Feels like {displayTemp(weather.current.apparent_temperature)}
                </p>
              </div>
              <CurrentIcon className="main-weather-icon" size={104} />
            </div>

            <div className="weather-advice">
              <span>✦ SMART WEATHER INSIGHT</span>
              <p>{getAdvice()}</p>
            </div>
          </div>

          <div className="section-title">
            <h3>Next 6 Hours</h3>
            <span>HOURLY FORECAST</span>
          </div>

          <div className="hourly-grid">
            {hourly.map((item) => {
              const info = getWeather(item.code);
              const Icon = info.Icon;

              return (
                <div className="hour-card" key={item.time}>
                  <span>
                    {new Date(item.time).toLocaleTimeString([], {
                      hour: "numeric",
                    })}
                  </span>
                  <Icon size={25} />
                  <strong>{displayTemp(item.temperature)}</strong>
                  <small><Droplets size={12} /> {item.rain ?? 0}%</small>
                </div>
              );
            })}
          </div>

          <div className="section-title">
            <h3>Weather Details</h3>
            <span>LIVE MEASUREMENTS</span>
          </div>

          <div className="details-grid">
            <div className="detail-card">
              <Droplets />
              <span>Humidity</span>
              <strong>{weather.current.relative_humidity_2m}%</strong>
            </div>

            <div className="detail-card">
              <Wind />
              <span>Wind speed</span>
              <strong>{weather.current.wind_speed_10m} km/h</strong>
            </div>

            <div className="detail-card">
              <Thermometer />
              <span>Feels like</span>
              <strong>{displayTemp(weather.current.apparent_temperature)}</strong>
            </div>

            <div className="detail-card">
              <Eye />
              <span>UV index max</span>
              <strong>{weather.daily.uv_index_max[0]}</strong>
            </div>
          </div>

          <p className="updated-note">
            Weather data provided by Open-Meteo.
          </p>
        </section>
      )}

      <footer className="footer">
        <a className="brand footer-brand" href="/">
          <span className="brand-icon"><Sun size={18} /></span>
          <span>Sky<span>Sense</span></span>
        </a>
        <p>Understand the sky. Plan your day.</p>
      </footer>
    </main>
  );
}

export default App;