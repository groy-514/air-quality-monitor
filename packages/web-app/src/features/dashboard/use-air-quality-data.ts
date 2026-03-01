"use client";

import { useEffect, useState } from "react";

export interface DailyReading {
  date: string;
  avgCo2: number;
  minCo2: number;
  maxCo2: number;
  avgTemp: number;
  minTemp: number;
  maxTemp: number;
  avgHumidity: number;
  minHumidity: number;
  maxHumidity: number;
  avgPm25: number;
  minPm25: number;
  maxPm25: number;
  readings: string;
}

export function useAirQualityData(days = 100) {
  const [data, setData] = useState<DailyReading[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/air-quality?days=${days}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch data");
        return res.json();
      })
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [days]);

  return { data, loading, error };
}
