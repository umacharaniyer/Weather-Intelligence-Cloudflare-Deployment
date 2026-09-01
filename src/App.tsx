/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Search, Loader2, MapPin, Sun } from 'lucide-react';
import { WeatherResponse } from './types';
import { WeatherIcon } from './components/WeatherIcon';
import { getWeatherDescription, formatDate } from './lib/weather-utils';
import { motion } from 'motion/react';
import ReactMarkdown from 'react-markdown';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

export default function App() {
  const [cityQuery, setCityQuery] = useState('');
  const [weatherData, setWeatherData] = useState<WeatherResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unit, setUnit] = useState<'C' | 'F'>('F');

  const formatTemp = (celsius: number) => {
    return unit === 'F' ? Math.round(celsius * 9 / 5 + 32) : Math.round(celsius);
  };

  const formatWindSpeed = (kmh: number) => {
    return unit === 'F' ? Math.round(kmh * 0.621371) : Math.round(kmh);
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cityQuery.trim()) return;

    setLoading(true);
    setError(null);
    try {
      // 1. Geocode locally on the client
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cityQuery)}&count=1`;
      const geoRes = await fetch(geoUrl);
      if (!geoRes.ok) throw new Error('Failed to fetch location data');
      const geoData = await geoRes.json();

      if (!geoData.results || geoData.results.length === 0) {
        throw new Error('City not found');
      }

      const location = geoData.results[0];
      const lat = location.latitude;
      const lon = location.longitude;
      const cityName = location.name;
      const country = location.country || '';

      // 2. Fetch Weather locally on the client
      const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max&timezone=auto`;
      const weatherRes = await fetch(weatherUrl);
      if (!weatherRes.ok) throw new Error('Failed to fetch weather data');
      const weatherDataObj = await weatherRes.json();

      // 3. Fallback Heuristics for Planning Intel (No API key needed)
      const maxRain = Math.max(...weatherDataObj.daily.precipitation_probability_max);
      const maxTemp = Math.max(...weatherDataObj.daily.temperature_2m_max);
      const maxUv = Math.max(...weatherDataObj.daily.uv_index_max);

      let recommendations = `**General Outlook:** The week ahead in ${cityName} looks to reach up to ${Math.round(maxTemp)}°C.\n\n`;
      if (maxRain > 50) {
        recommendations += `- **Rain Alert:** High chance of precipitation (${maxRain}%). Don't forget an umbrella or rain jacket.\n`;
      } else {
        recommendations += `- **Dry Conditions:** Low chance of rain this week.\n`;
      }
      
      if (maxTemp < 10) {
        recommendations += `- **Cold Weather:** Temperatures will be quite cold. Layer up warmly!\n`;
      } else if (maxTemp > 25) {
         recommendations += `- **Warm Weather:** It's going to be warm. Stay hydrated.\n`;
      } else {
         recommendations += `- **Mild Weather:** Comfortable temperatures expected.\n`;
      }

      if (maxUv >= 6) {
        recommendations += `- **Sun Protection:** High UV index expected. Sunscreen is recommended.\n`;
      }

      setWeatherData({
        city: cityName,
        country,
        weather: weatherDataObj,
        recommendations
      });
    } catch (err: any) {
      setError(err.message || 'An error occurred while fetching weather.');
      setWeatherData(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0F172A] text-slate-100 font-sans p-6 md:p-8 overflow-x-hidden">
      <div className="max-w-6xl mx-auto space-y-10">
        
        {/* Header & Search */}
        <header className="flex flex-col md:flex-row justify-between items-center gap-6 mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-500 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <MapPin className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">WEATHER<span className="text-indigo-400">INTEL</span></h1>
          </div>
          
          <form onSubmit={handleSearch} className="w-full md:flex-1 max-w-md md:mx-12 relative group flex gap-2">
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-slate-400 group-focus-within:text-indigo-400 transition-colors" />
              </div>
              <input
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder="Search city (e.g. Reykjavik, Iceland)"
                className="block w-full pl-10 pr-4 py-2.5 border border-slate-700 rounded-full bg-slate-800/50 text-sm text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 placeholder-slate-500 transition-all"
              />
            </div>
            <button 
              type="button"
              onClick={() => setUnit(unit === 'C' ? 'F' : 'C')}
              className="bg-slate-800/50 hover:bg-slate-700 border border-slate-700 px-4 py-2.5 rounded-full text-sm font-bold transition-colors flex items-center gap-2 shrink-0"
            >
              <span className={unit === 'C' ? 'text-white' : 'text-slate-500'}>°C</span>
              <span className="text-slate-600">|</span>
              <span className={unit === 'F' ? 'text-white' : 'text-slate-500'}>°F</span>
            </button>
          </form>

          <div className="hidden md:block text-right">
            <div className="text-sm font-medium text-slate-400 uppercase tracking-widest">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</div>
            <div className="text-lg font-semibold">{new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</div>
          </div>
        </header>

        {/* States */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20 space-y-4">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
            <p className="text-slate-400 animate-pulse">Analyzing meteorological data...</p>
          </div>
        )}

        {error && (
          <div className="p-6 bg-red-900/20 text-red-400 rounded-2xl text-center border border-red-900/50">
            {error}
          </div>
        )}

        {/* Results */}
        {weatherData && !loading && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6"
          >
            <div className="lg:col-span-8 flex flex-col gap-6">
              {/* Current Weather */}
              <div className="bg-gradient-to-br from-indigo-600/20 to-slate-800/50 border border-indigo-500/20 rounded-[2rem] p-8 flex flex-col sm:flex-row justify-between items-start sm:items-center relative overflow-hidden min-h-[300px]">
                <div className="relative z-10">
                  <div className="text-indigo-400 font-medium mb-1">Current Weather — {weatherData.city}</div>
                  <div className="text-7xl md:text-8xl font-black mb-2 tracking-tighter">
                    {formatTemp(weatherData.weather.current.temperature_2m)}°{unit}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xl md:text-2xl font-medium">
                      {getWeatherDescription(weatherData.weather.current.weather_code)}
                    </span>
                    <span className="text-slate-400 border-l border-slate-600 pl-2 ml-2">
                      {weatherData.country}
                    </span>
                  </div>
                </div>
                
                <div className="relative z-10 text-left sm:text-right flex flex-col gap-4 mt-8 sm:mt-0 w-full sm:w-auto">
                  <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                    <div>
                      <div className="text-xs text-slate-400 uppercase">Wind Speed</div>
                      <div className="text-lg font-semibold">{formatWindSpeed(weatherData.weather.current.wind_speed_10m)} {unit === 'F' ? 'mph' : 'km/h'}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-400 uppercase">Condition</div>
                      <WeatherIcon code={weatherData.weather.current.weather_code} className="h-7 w-7 text-indigo-400 mt-0.5 sm:ml-auto" />
                    </div>
                  </div>
                </div>
                <div className="absolute -bottom-10 -right-10 w-64 h-64 bg-indigo-500/10 blur-3xl rounded-full pointer-events-none"></div>
              </div>

              {/* 7-Day Forecast */}
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-4 flex-1">
                {weatherData.weather.daily.time.map((time, idx) => (
                  <div key={time} className={`${idx === 0 ? 'bg-indigo-500/10 border border-indigo-500/30' : 'bg-slate-800/40 border border-slate-700/50'} rounded-2xl p-4 flex flex-col items-center justify-between text-center min-h-[140px]`}>
                    <div className={`text-xs font-bold uppercase ${idx === 0 ? 'text-indigo-400' : 'text-slate-500'}`}>
                      {idx === 0 ? 'Today' : formatDate(time).split(' ')[0]}
                    </div>
                    <WeatherIcon code={weatherData.weather.daily.weather_code[idx]} className={`w-8 h-8 my-2 ${idx === 0 ? 'text-white' : 'text-slate-300'}`} />
                    <div>
                      <div className="text-lg font-bold">{formatTemp(weatherData.weather.daily.temperature_2m_max[idx])}°</div>
                      <div className={`text-xs ${idx === 0 ? 'text-indigo-400/60' : 'text-slate-500'}`}>{formatTemp(weatherData.weather.daily.temperature_2m_min[idx])}°</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* UV Index Chart */}
              <div className="bg-slate-800/60 border border-slate-700/50 rounded-[2rem] p-6 flex flex-col">
                <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                  <Sun className="w-5 h-5 text-indigo-400" />
                  Max UV Index
                </h2>
                <div className="h-[200px] w-full mt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart 
                      data={weatherData.weather.daily.time.map((time, idx) => ({
                        day: idx === 0 ? 'Today' : formatDate(time).split(' ')[0],
                        uv: weatherData.weather.daily.uv_index_max[idx]
                      }))} 
                      margin={{ top: 10, right: 10, left: -25, bottom: 0 }}
                    >
                      <XAxis dataKey="day" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                      <Tooltip 
                        cursor={{ fill: '#334155', opacity: 0.4 }}
                        contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '12px', color: '#f1f5f9' }}
                        itemStyle={{ color: '#818cf8', fontWeight: 'bold' }}
                      />
                      <Bar dataKey="uv" fill="#818cf8" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

            </div>

            <div className="lg:col-span-4 flex flex-col gap-6">
              {/* AI Recommendations */}
              <div className="bg-slate-800/60 border border-slate-700/50 rounded-[2rem] p-6 flex flex-col h-full">
                <h2 className="text-lg font-semibold mb-6 flex items-center gap-2">
                  <Search className="w-5 h-5 text-indigo-400" />
                  Planning Intel
                </h2>
                <div className="space-y-4 flex-1">
                  <ReactMarkdown
                    components={{
                      ul: ({node, ...props}) => <ul className="space-y-4" {...props} />,
                      li: ({node, ...props}) => (
                        <li className="bg-indigo-500/10 border border-indigo-500/20 rounded-2xl p-4 list-none" {...props} />
                      ),
                      p: ({node, ...props}) => <p className="text-sm text-slate-400 leading-relaxed mt-2 m-0" {...props} />,
                      strong: ({node, ...props}) => (
                        <strong className="flex items-center gap-3 mb-1">
                          <span className="font-bold text-indigo-200">{props.children}</span>
                        </strong>
                      )
                    }}
                  >
                    {weatherData.recommendations}
                  </ReactMarkdown>
                </div>
              </div>
            </div>

          </motion.div>
        )}
      </div>
    </div>
  );
}

