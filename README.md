# Weather Forecast

A React weather dashboard powered by the OpenWeather Current Weather and 5 Day / 3 Hour Forecast APIs.

## Setup

1. Install Node.js (version 20 or newer).
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env.local` and set `VITE_OPENWEATHER_API_KEY` to your OpenWeather API key.
4. Start the development server with `npm run dev`.

Create a production build with `npm run build`.

The API key is used by the browser app and is visible to users in client-side requests and built assets. Do not use this setup for a key that must remain secret; use a server-side proxy for production or other public deployments.

The app supports city search, current conditions, a five-day forecast, and saved locations stored in the browser.
