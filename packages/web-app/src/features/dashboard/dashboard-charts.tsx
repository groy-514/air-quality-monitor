"use client";

import { useAirQualityData } from "./use-air-quality-data";
import { Co2Chart } from "./co2-chart";
import { TemperatureChart } from "./temperature-chart";
import { HumidityChart } from "./humidity-chart";
import { Pm25Chart } from "./pm25-chart";

export function DashboardCharts() {
  const { data, loading, error } = useAirQualityData(100);

  if (loading) {
    return (
      <div className="flex h-[400px] items-center justify-center text-muted-foreground">
        Loading chart data…
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex h-[400px] items-center justify-center text-destructive">
        {error}
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="flex h-[400px] items-center justify-center text-muted-foreground">
        No data available
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <Co2Chart data={data} />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <TemperatureChart data={data} />
        <HumidityChart data={data} />
      </div>
      <Pm25Chart data={data} />
    </div>
  );
}
