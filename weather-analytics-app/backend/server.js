const express = require('express');
const axios = require('axios');
const cors = require('cors');
const { expressjwt: jwt } = require('express-jwt');
const jwks = require('jwks-rsa');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Auth0 configuration
const auth0Domain = process.env.AUTH0_DOMAIN;
const audience = process.env.AUTH0_AUDIENCE;

// JWT validation middleware
const jwtCheck = jwt({
  secret: jwks.expressJwtSecret({
    cache: true,
    rateLimit: true,
    jwksRequestsPerMinute: 5,
    jwksUri: `https://${auth0Domain}/.well-known/jwks.json`
  }),
  audience: audience,
  issuer: `https://${auth0Domain}/`,
  algorithms: ['RS256']
});

// Cache object
const weatherCache = {
  data: null,
  timestamp: null
};

// Your Comfort Index Formula
function calculateComfortIndex(temp, humidity, windSpeed) {
  // Convert temperature from Kelvin to Celsius
  const tempC = temp - 273.15;
  
  // Comfort Index Formula (0-100 scale)
  // Ideal conditions: 22°C, 45% humidity, 5 m/s wind
  const idealTemp = 22;
  const idealHumidity = 45;
  const idealWind = 5;
  
  // Calculate deviations from ideal
  const tempDiff = Math.abs(tempC - idealTemp);
  const humidityDiff = Math.abs(humidity - idealHumidity);
  const windDiff = Math.abs(windSpeed - idealWind);
  
  // Weight factors
  const tempWeight = 0.5;  // Temperature is most important
  const humidityWeight = 0.3;  // Humidity is second
  const windWeight = 0.2;  // Wind is least important
  
  // Calculate score
  const tempScore = Math.max(0, 100 - (tempDiff * 5));
  const humidityScore = Math.max(0, 100 - (humidityDiff * 1.5));
  const windScore = Math.max(0, 100 - (windDiff * 4));
  
  // Weighted average
  const comfortScore = (tempScore * tempWeight) + 
                      (humidityScore * humidityWeight) + 
                      (windScore * windWeight);
  
  // Ensure score is between 0-100 and round to 2 decimals
  return Math.min(100, Math.max(0, Math.round(comfortScore * 100) / 100));
}

// Public test endpoint
app.get('/api/public', (req, res) => {
  res.json({ 
    message: 'This is a public endpoint - no authentication required',
    timestamp: new Date().toISOString()
  });
});

// Protected weather endpoint
app.get('/api/weather', jwtCheck, async (req, res) => {
  try {
    // Check cache (5 minutes = 300000 milliseconds)
    if (weatherCache.data && weatherCache.timestamp && 
        (Date.now() - weatherCache.timestamp) < 300000) {
      console.log('Cache HIT');
      return res.json({
        source: 'cache',
        data: weatherCache.data,
        cacheStatus: 'HIT'
      });
    }
    
    console.log('Cache MISS - Fetching new data');
    
    // Read cities from file
    const cities = require('../data/cities.json').cities;
    
    // Fetch weather for all cities
    const weatherPromises = cities.map(city => 
      axios.get(`https://api.openweathermap.org/data/2.5/weather?id=${city.CityCode}&appid=${process.env.OPENWEATHER_API_KEY}`)
    );
    
    const responses = await Promise.all(weatherPromises);
    
    // Process data
    const processedData = responses.map((response, index) => {
      const data = response.data;
      const cityName = cities[index].CityName;
      
      // Calculate comfort index
      const comfortIndex = calculateComfortIndex(
        data.main.temp,
        data.main.humidity,
        data.wind.speed
      );
      
      return {
        city: cityName,
        temperature: Math.round(data.main.temp - 273.15),
        description: data.weather[0].description,
        humidity: data.main.humidity,
        windSpeed: data.wind.speed,
        comfortIndex: comfortIndex,
        timestamp: new Date().toISOString()
      };
    });
    
    // Sort by comfort index (highest first)
    const sortedData = processedData.sort((a, b) => b.comfortIndex - a.comfortIndex);
    
    // Add rank
    const rankedData = sortedData.map((item, index) => ({
      ...item,
      rank: index + 1
    }));
    
    // Update cache
    weatherCache.data = rankedData;
    weatherCache.timestamp = Date.now();
    
    res.json({
      source: 'api',
      data: rankedData,
      cacheStatus: 'MISS'
    });
    
  } catch (error) {
    console.error('Error:', error.message);
    res.status(500).json({ error: 'Failed to fetch weather data' });
  }
});

// Cache status endpoint (protected)
app.get('/api/cache-status', jwtCheck, (req, res) => {
  const isCacheValid = weatherCache.timestamp && 
                       (Date.now() - weatherCache.timestamp) < 300000;
  
  res.json({
    hasData: !!weatherCache.data,
    timestamp: weatherCache.timestamp,
    isCacheValid: isCacheValid,
    age: weatherCache.timestamp ? `${Math.round((Date.now() - weatherCache.timestamp) / 1000)} seconds` : 'No cache'
  });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});