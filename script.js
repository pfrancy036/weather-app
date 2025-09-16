const API_KEY = "d25bbd1f2cef83780ce89f4bc24002e3";

const searchBtn = document.getElementById("searchBtn");
const cityInput = document.getElementById("cityInput");
const currentWeather = document.getElementById("currentWeather");
const cityName = document.getElementById("cityName");
const condition = document.getElementById("condition");
const temperature = document.getElementById("temperature");
const feelsLike = document.getElementById("feelsLike");
const weatherIcon = document.getElementById("weatherIcon");
const humidity = document.getElementById("humidity");
const wind = document.getElementById("wind");
const sunrise = document.getElementById("sunrise");
const sunset = document.getElementById("sunset");
const forecastContainer = document.getElementById("forecast");
const hourlyForecast = document.getElementById("hourlyForecast");
const errorMessage = document.getElementById("errorMessage");
const loading = document.getElementById("loading");
const historyDiv = document.getElementById("history");
const refreshBtn = document.getElementById("refreshBtn");

let lastCity = "";

// Convert Unix timestamp to readable time
function formatTime(unix, timezone) {
  const date = new Date((unix + timezone) * 1000);
  return date.toUTCString().match(/\d{2}:\d{2}/)[0];
}

// Fetch weather (current + forecast)
async function getWeather(city, isRefresh = false) {
  try {
    errorMessage.textContent = "";
    loading.classList.remove("hidden");
    currentWeather.classList.add("hidden");
    forecastContainer.classList.add("hidden");
    hourlyForecast.classList.add("hidden");

    // 1. Get city coordinates
    const geoRes = await fetch(
      `https://api.openweathermap.org/geo/1.0/direct?q=${city}&limit=1&appid=${API_KEY}`
    );
    const geoData = await geoRes.json();
    if (!geoData.length) throw new Error("City not found");

    const { lat, lon, name, country } = geoData[0];
    lastCity = name;

    // 2. Current weather
    const currentRes = await fetch(
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`
    );
    const currentData = await currentRes.json();

    cityName.textContent = `${name}, ${country}`;
    condition.textContent = currentData.weather[0].main;
    temperature.textContent = `${Math.round(currentData.main.temp)}°C`;
    feelsLike.textContent = `Feels Like: ${Math.round(currentData.main.feels_like)}°C`;
    humidity.textContent = `Humidity: ${currentData.main.humidity}%`;
    wind.textContent = `Wind Speed: ${currentData.wind.speed} km/h`;
    sunrise.textContent = `🌅 Sunrise: ${formatTime(currentData.sys.sunrise, currentData.timezone)}`;
    sunset.textContent = `🌇 Sunset: ${formatTime(currentData.sys.sunset, currentData.timezone)}`;
    weatherIcon.src = `https://openweathermap.org/img/wn/${currentData.weather[0].icon}@2x.png`;

    // Background gradient with day/night check
    const now = Math.floor(Date.now() / 1000);
    const isNight = now < currentData.sys.sunrise || now > currentData.sys.sunset;
    setBackground(currentData.weather[0].main, isNight);

    currentWeather.classList.remove("hidden");

    // 3. Forecast (next 3 days + hourly)
    const forecastRes = await fetch(
      `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&units=metric&appid=${API_KEY}`
    );
    const forecastData = await forecastRes.json();

    // Hourly (next 6 hours)
    const hourly = forecastData.list.slice(0, 6);
    hourlyForecast.innerHTML = "";
    hourly.forEach(hour => {
      const date = new Date(hour.dt_txt);
      const time = date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const icon = hour.weather[0].icon;
      const temp = Math.round(hour.main.temp);

      const card = document.createElement("div");
      card.classList.add("hour-card");
      card.innerHTML = `
        <p>${time}</p>
        <img src="https://openweathermap.org/img/wn/${icon}.png" />
        <p>${temp}°C</p>
      `;
      hourlyForecast.appendChild(card);
    });
    hourlyForecast.classList.remove("hidden");

    // Daily (next 3 days at 12:00)
    const dailyForecasts = forecastData.list.filter(item =>
      item.dt_txt.includes("12:00:00")
    );

    forecastContainer.innerHTML = "";
    dailyForecasts.slice(0, 3).forEach(day => {
      const date = new Date(day.dt_txt);
      const dayName = date.toLocaleDateString("en-US", { weekday: "short" });
      const icon = day.weather[0].icon;
      const tempMin = Math.round(day.main.temp_min);
      const tempMax = Math.round(day.main.temp_max);

      const card = document.createElement("div");
      card.classList.add("forecast-card");
      card.innerHTML = `
        <h4>${dayName}</h4>
        <img src="https://openweathermap.org/img/wn/${icon}.png" alt="icon"/>
        <p>${tempMax}° / ${tempMin}°</p>
      `;
      forecastContainer.appendChild(card);
    });

    forecastContainer.classList.remove("hidden");

    // Save history
    if (!isRefresh) saveHistory(name);

  } catch (error) {
    errorMessage.textContent = error.message;
  } finally {
    loading.classList.add("hidden");
  }
}

// Background gradients
function setBackground(condition, isNight) {
  if (isNight) {
    document.body.style.background = "linear-gradient(45deg, #141E30, #243B55)";
  } else {
    switch (condition.toLowerCase()) {
      case "clear":
        document.body.style.background = "linear-gradient(45deg, #56CCF2, #2F80ED)";
        break;
      case "clouds":
        document.body.style.background = "linear-gradient(45deg, #757F9A, #D7DDE8)";
        break;
      case "rain":
        document.body.style.background = "linear-gradient(45deg, #000046, #1CB5E0)";
        break;
      case "snow":
        document.body.style.background = "linear-gradient(45deg, #E0EAFC, #CFDEF3)";
        break;
      case "thunderstorm":
        document.body.style.background = "linear-gradient(45deg, #232526, #414345)";
        break;
      case "mist":
      case "fog":
        document.body.style.background = "linear-gradient(45deg, #606c88, #3f4c6b)";
        break;
      default:
        document.body.style.background = "linear-gradient(45deg, #4facfe, #00f2fe)";
    }
  }
  document.body.style.backgroundSize = "400% 400%";
  document.body.style.animation = "gradientBG 12s ease infinite";
}

// Search history
function saveHistory(city) {
  let history = JSON.parse(localStorage.getItem("weatherHistory")) || [];
  history = [city, ...history.filter(c => c !== city)].slice(0, 3);
  localStorage.setItem("weatherHistory", JSON.stringify(history));
  renderHistory();
}

function renderHistory() {
  const history = JSON.parse(localStorage.getItem("weatherHistory")) || [];
  historyDiv.innerHTML = "";
  history.forEach(city => {
    const btn = document.createElement("button");
    btn.textContent = city;
    btn.onclick = () => getWeather(city);
    historyDiv.appendChild(btn);
  });
}

// Events
searchBtn.addEventListener("click", () => {
  const city = cityInput.value.trim();
  if (city) getWeather(city);
  else errorMessage.textContent = "Please enter a city name.";
});

cityInput.addEventListener("keypress", e => {
  if (e.key === "Enter") searchBtn.click();
});

refreshBtn.addEventListener("click", () => {
  if (lastCity) getWeather(lastCity, true);
});

// Init history
renderHistory();
