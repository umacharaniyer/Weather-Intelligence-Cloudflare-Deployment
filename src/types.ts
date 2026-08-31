export interface DailyWeather {
  time: string[];
  weather_code: number[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
  precipitation_probability_max: number[];
  uv_index_max: number[];
}

export interface CurrentWeather {
  time: string;
  temperature_2m: number;
  weather_code: number;
  wind_speed_10m: number;
}

export interface WeatherData {
  current: CurrentWeather;
  daily: DailyWeather;
}

export interface WeatherResponse {
  city: string;
  country: string;
  weather: WeatherData;
  recommendations: string;
}
