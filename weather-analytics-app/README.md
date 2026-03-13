const readmeContent = `# Weather Analytics App

A secure weather analytics application that retrieves weather data from OpenWeatherMap, processes it using a custom Comfort Index metric, and presents meaningful insights with authentication.

## Features

- ✅ Weather data retrieval for 10+ cities
- ✅ Custom Comfort Index algorithm (0-100 scale)
- ✅ Server-side caching (5-minute TTL)
- ✅ Responsive UI (desktop + mobile)
- ✅ Authentication with Auth0
- ✅ Multi-Factor Authentication (MFA) via email
- ✅ Whitelist-only access

## Setup Instructions

### Prerequisites

- Node.js (v24.11.0 or higher)
- npm (included with Node.js)
- OpenWeatherMap API key (free tier) - Get it from https://openweathermap.org/api
- Auth0 account (free tier) - Sign up at https://auth0.com

### Step 1: Clone the Repository

\`\`\`bash
git clone https://github.com/YOUR_USERNAME/weather-analytics-app.git
cd weather-analytics-app
\`\`\`

### Step 2: Backend Setup

\`\`\`bash
# Navigate to backend folder
cd backend

# Install dependencies
npm install express axios dotenv cors express-jwt jwks-rsa
npm install nodemon --save-dev

# Create .env file
\`\`\`

Create a \`.env\` file in the \`backend\` folder:

\`\`\`env
PORT=5000
OPENWEATHER_API_KEY=your_openweather_api_key_here
AUTH0_DOMAIN=your_auth0_domain.us.auth0.com
AUTH0_AUDIENCE=https://your-auth0-api-identifier.com
\`\`\`

### Step 3: Frontend Setup

\`\`\`bash
# Navigate to frontend folder
cd ../frontend

# Install dependencies
npm install react react-dom react-scripts @auth0/auth0-react axios react-router-dom

# Start the development server
npm start
\`\`\`

### Step 4: Auth0 Configuration

#### 4.1 Create an Auth0 Application

1. Log in to your Auth0 Dashboard
2. Go to **Applications → Applications**
3. Click **+ Create Application**
4. Name: "Weather Analytics React App"
5. Select **Single Page Web Application**
6. Click **Create**

#### 4.2 Configure Application Settings

In the application Settings tab, add these URLs:

\`\`\`
Allowed Callback URLs: http://localhost:3000/callback
Allowed Logout URLs: http://localhost:3000
Allowed Web Origins: http://localhost:3000
Allowed Origins (CORS): http://localhost:3000
\`\`\`

#### 4.3 Create an API

1. Go to **Applications → APIs**
2. Click **+ Create API**
3. Name: "Weather Analytics API"
4. Identifier: \`https://weather-analytics-api.com\`
5. Signing Algorithm: RS256
6. Click **Create**

#### 4.4 Update Frontend Configuration

Update \`frontend/src/index.js\` with your Auth0 credentials:

\`\`\`javascript
const auth0Config = {
  domain: 'your-auth0-domain.us.auth0.com',
  clientId: 'your-client-id',
  authorizationParams: {
    redirect_uri: window.location.origin + '/callback',
    audience: 'https://weather-analytics-api.com',
    scope: 'openid profile email'
  },
  cacheLocation: 'localstorage',
  useRefreshTokens: true
};
\`\`\`

#### 4.5 Update Backend Configuration

Update \`backend/.env\` with your Auth0 credentials:

\`\`\`env
PORT=5000
OPENWEATHER_API_KEY=your_openweather_api_key_here
AUTH0_DOMAIN=your-auth0-domain.us.auth0.com
AUTH0_AUDIENCE=https://weather-analytics-api.com
\`\`\`

#### 4.6 Disable Public Signups

1. Go to **Authentication → Database**
2. Click on **"Username-Password-Authentication"**
3. Scroll to **Settings** section
4. Toggle **"Disable Sign Ups"** to ON
5. Click **Save**

#### 4.7 Create Test User

1. Go to **User Management → Users**
2. Click **+ Create User**
3. Fill in:
   - Email: \`careers@fidenz.com\`
   - Password: \`Pass#fidenz\`
   - Connection: \`Username-Password-Authentication\`
4. Click **Create**
5. Open the user profile and toggle **"Email Verified"** to ON
6. Click **Save**

#### 4.8 Create Whitelist Action

1. Go to **Actions → Triggers → Post-Login**
2. Click **"Add Action"** → **"Build Custom"**
3. Name: "Email Whitelist Check"
4. Add this code:

\`\`\`javascript
exports.onExecutePostLogin = async (event, api) => {
  const whitelist = ['careers@fidenz.com'];
  const userEmail = event.user.email ? event.user.email.toLowerCase() : '';
  
  const isAllowed = whitelist.some(email => 
    email.toLowerCase() === userEmail
  );
  
  if (!isAllowed) {
    api.access.deny('Access denied. Your email is not authorized.');
  }
};
\`\`\`

5. Click **"Deploy"**
6. Drag the action into the login flow between **Start** and **Complete**
7. Click **"Apply"**

### Step 5: Run the Application

**Terminal 1 (Backend):**

\`\`\`bash
cd backend
npx nodemon server.js
\`\`\`

**Terminal 2 (Frontend):**

\`\`\`bash
cd frontend
npm start
\`\`\`

Visit \`http://localhost:3000\` and log in with:

- Email: \`careers@fidenz.com\`
- Password: \`Pass#fidenz\`

## Comfort Index Formula

### Formula Explanation

The Comfort Index is a custom metric designed to quantify how comfortable the weather feels for an average person. It combines three key weather parameters:

- **Temperature** (°C)
- **Humidity** (%)
- **Wind Speed** (m/s)

### The Formula

\`\`\`javascript
function calculateComfortIndex(temp, humidity, windSpeed) {
  // Convert temperature from Kelvin to Celsius
  const tempC = temp - 273.15;
  
  // Ideal conditions (based on human comfort research)
  const idealTemp = 22;      // 22°C (room temperature)
  const idealHumidity = 45;  // 45% (comfortable humidity)
  const idealWind = 5;       // 5 m/s (light breeze)
  
  // Calculate deviations from ideal
  const tempDiff = Math.abs(tempC - idealTemp);
  const humidityDiff = Math.abs(humidity - idealHumidity);
  const windDiff = Math.abs(windSpeed - idealWind);
  
  // Weight factors
  const tempWeight = 0.5;    // Temperature is most important
  const humidityWeight = 0.3; // Humidity is second
  const windWeight = 0.2;     // Wind is least important
  
  // Calculate component scores (higher deviation = lower score)
  const tempScore = Math.max(0, 100 - (tempDiff * 5));
  const humidityScore = Math.max(0, 100 - (humidityDiff * 1.5));
  const windScore = Math.max(0, 100 - (windDiff * 4));
  
  // Weighted average
  const comfortScore = (tempScore * tempWeight) + 
                      (humidityScore * humidityWeight) + 
                      (windScore * windWeight);
  
  // Ensure score is between 0-100
  return Math.min(100, Math.max(0, Math.round(comfortScore * 100) / 100));
}
\`\`\`

### Reasoning Behind Variable Weights

| Parameter | Weight | Reasoning |
|-----------|--------|-----------|
| **Temperature** | 0.5 (50%) | Temperature has the greatest impact on human comfort. Extreme heat or cold makes outdoor activities unpleasant or dangerous. |
| **Humidity** | 0.3 (30%) | Humidity affects how temperature feels. High humidity prevents sweat evaporation, making hot days feel hotter. |
| **Wind Speed** | 0.2 (20%) | Wind can provide cooling relief on hot days but can make cold days feel colder (wind chill effect). |

The weights were assigned based on:

1. **Human perception studies** - temperature is consistently ranked as the primary comfort factor
2. **Practical experience** - humidity significantly impacts comfort during both summer and winter
3. **Diminishing returns** - wind has noticeable but less critical impact on comfort

### Trade-offs Considered

| Trade-off | Decision | Rationale |
|-----------|----------|-----------|
| **Temperature Scale** | Celsius vs. Kelvin | Used Celsius after conversion for human-readable values |
| **Linear vs. Non-linear Scoring** | Linear scoring | Simpler to understand and implement; easier to debug |
| **Number of Parameters** | 3 parameters | Balance between accuracy and simplicity; more parameters would add complexity with diminishing returns |
| **Ideal Values** | Fixed vs. Adaptive | Fixed values (22°C, 45%, 5 m/s) provide consistent baseline; adaptive would be more complex |
| **Penalty Function** | Linear penalty vs. exponential | Linear penalty is more predictable and easier to explain |

## Cache Design Explanation

### Architecture

The application implements a simple but effective **in-memory caching strategy**:

\`\`\`javascript
const weatherCache = {
  data: null,      // Processed weather data
  timestamp: null  // Cache timestamp
};
\`\`\`

### Cache Flow

1. **Client Request** → Weather API endpoint
2. **Cache Check**: Check if cache exists and is valid
3. **Cache Hit** (≤ 5 minutes old): Return cached data immediately
4. **Cache Miss** (> 5 minutes old or no cache):
   - Fetch fresh data from OpenWeatherMap
   - Process data with Comfort Index formula
   - Update cache with new data and timestamp
   - Return fresh data

### Cache Invalidation Strategy

- **Time-based invalidation**: Cache expires after 5 minutes (300,000 ms)
- **Manual refresh**: Users can trigger a manual refresh via UI button
- **No stale-while-revalidate**: Keep implementation simple for assignment

### Cache Status Endpoint

A debug endpoint \`/api/cache-status\` shows:

- Whether cache exists
- Timestamp of last cache update
- Cache validity status
- Age of current cache

### Why This Design?

| Consideration | Implementation | Reasoning |
|---------------|----------------|-----------|
| **Storage** | In-memory | Simple, no external dependencies; suitable for single-instance deployment |
| **TTL** | 5 minutes | OpenWeatherMap free tier limits; balances freshness with API rate limits |
| **Cache Key** | Single key for all cities | All data fetched in one batch; simplifies implementation |
| **Serialization** | Full response caching | Processed data ready to serve; reduces CPU load |

## Known Limitations

### Technical Limitations

1. **In-memory cache only**
   - Cache doesn't persist across server restarts
   - Not suitable for multi-instance deployments without sticky sessions

2. **Single API key**
   - Rate limited to 60 calls/minute (OpenWeatherMap free tier)
   - Could exceed limits with high traffic

3. **Batch processing**
   - Fetches all cities in parallel (could overwhelm API with many cities)
   - No retry logic for failed city fetches

4. **No unit tests**
   - Comfort Index formula not unit tested (bonus requirement not implemented)

5. **Dark mode not implemented**
   - UI only supports light mode (bonus requirement not implemented)

### Functional Limitations

1. **Fixed city list**
   - Only 10 predefined cities; no ability to add/remove cities
   - Cities hardcoded in cities.json

2. **Static ideal values**
   - Comfort Index uses fixed ideal values (22°C, 45%, 5 m/s)
   - Doesn't account for seasonal or regional preferences

3. **No historical data**
   - Only shows current weather; no temperature trends or graphs
   - Bonus features (graphs, trends) not implemented

4. **Limited error handling**
   - Basic error messages; no graceful degradation if API fails
   - No fallback data if OpenWeatherMap is unavailable

5. **Auth0 dependency**
   - Requires internet connection and Auth0 availability
   - No offline fallback authentication

### Security Considerations

1. **JWT validation** implemented but no token revocation
2. **Environment variables** store secrets but could be exposed in logs
3. **No HTTPS in development** (only production)

## Testing Credentials

Use these credentials to test the application:

\`\`\`
Email: careers@fidenz.com
Password: Pass#fidenz
\`\`\`

## Project Structure

\`\`\`
weather-analytics-app/
├── backend/
│   ├── controllers/         # Route controllers
│   ├── routes/              # API routes
│   ├── services/            # Business logic
│   ├── utils/               # Utility functions
│   ├── cache/               # Cache implementation
│   ├── server.js            # Main server file
│   └── .env                 # Environment variables
├── frontend/
│   ├── public/              # Static files
│   └── src/
│       ├── components/       # React components
│       ├── pages/           # Page components
│       ├── styles/          # CSS files
│       ├── App.js           # Main App component
│       └── index.js         # Entry point
├── data/
│   └── cities.json          # City codes
└── README.md                # This file
\`\`\`

## Technologies Used

- **Frontend**: React, React Router, Auth0 React SDK, Axios
- **Backend**: Node.js, Express, Axios, Express JWT, JWKS-RSA
- **Authentication**: Auth0 (MFA via email, whitelist access)
- **API**: OpenWeatherMap
- **Styling**: Custom CSS (responsive design)

## Responsive Design

The application is fully responsive and works on:

- **Desktop** (1024px+)
- **Tablet** (768px - 1023px)
- **Mobile** (320px - 767px)

The UI uses CSS Grid and Flexbox with media queries to adapt to different screen sizes.


---

