import { DashboardCharts } from "@/features/dashboard/dashboard-charts";

export default function Dashboard() {
  return (
    <div className="flex flex-col gap-6 p-6 max-w-5xl mx-auto w-full">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">
          Air Quality Dashboard
        </h1>
        <p className="text-muted-foreground text-sm mt-1">
          Indoor air quality readings from the AirGradient sensor
        </p>
      </div>
      <DashboardCharts />
    </div>
  );
}
