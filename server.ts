import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  app.get('/api/weather', async (req, res) => {
    try {
      const city = req.query.city as string;
      if (!city) {
        return res.status(400).json({ error: 'City is required' });
      }

      // 1. Geocode
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1`;
      const geoRes = await fetch(geoUrl);
      const geoData = await geoRes.json();

      if (!geoData.results || geoData.results.length === 0) {
        return res.status(404).json({ error: 'City not found' });
      }

      const location = geoData.results[0];
      const lat = location.latitude;
      const lon = location.longitude;
      const cityName = location.name;
      const country = location.country;

      // 2. Fetch Weather
      const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max&timezone=auto`;
      const weatherRes = await fetch(weatherUrl);
      const weatherData = await weatherRes.json();

      // 3. AI Recommendations
      let recommendations = '';
      if (process.env.GEMINI_API_KEY) {
        try {
          const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
          const prompt = `You are a helpful weather assistant. Here is the 7-day weather forecast for ${cityName}, ${country}:
Current temperature: ${weatherData.current.temperature_2m}°C, Wind speed: ${weatherData.current.wind_speed_10m} km/h.
The upcoming 7 days will have maximum temperatures ranging from ${Math.min(...weatherData.daily.temperature_2m_max)}°C to ${Math.max(...weatherData.daily.temperature_2m_max)}°C.
Provide 2-3 short, friendly, and practical bullet points with planning recommendations for someone living or visiting there this week (e.g., what to wear, activities to do, or things to watch out for like rain). Keep it under 100 words.`;

          const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
          });
          recommendations = response.text || 'Enjoy your week!';
        } catch (aiError) {
          console.error('Gemini API Error:', aiError);
          recommendations = 'AI recommendations are currently unavailable.';
        }
      } else {
        recommendations = 'Set your GEMINI_API_KEY to see AI recommendations!';
      }

      res.json({
        city: cityName,
        country,
        weather: weatherData,
        recommendations
      });
    } catch (error) {
      console.error('Weather API Error:', error);
      res.status(500).json({ error: 'Failed to fetch weather data' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
