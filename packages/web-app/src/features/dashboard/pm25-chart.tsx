"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { format, parseISO } from "date-fns";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { type DailyReading } from "./use-air-quality-data";

const chartConfig = {
  avgPm25: { label: "Avg PM2.5", color: "var(--chart-5)" },
  minPm25: { label: "Min", color: "var(--chart-2)" },
  maxPm25: { label: "Max", color: "var(--chart-1)" },
} satisfies ChartConfig;

export function Pm25Chart({ data }: { data: DailyReading[] }) {
  const latestAvg = data.length > 0 ? data[data.length - 1].avgPm25 : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-baseline gap-3">
          PM2.5 Particulate Matter
          {latestAvg !== null && (
            <span className="text-sm font-normal text-muted-foreground">
              Latest:{" "}
              <span className="font-medium text-foreground">
                {latestAvg} µg/m³
              </span>
            </span>
          )}
        </CardTitle>
        <CardDescription>Daily avg / min / max (µg/m³)</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[300px] w-full">
          <AreaChart
            data={data}
            margin={{ top: 4, right: 4, bottom: 0, left: 0 }}
          >
            <defs>
              <linearGradient id="fillPm25Avg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-avgPm25)" stopOpacity={0.3} />
                <stop offset="100%" stopColor="var(--color-avgPm25)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={32}
              tickFormatter={(v) => format(parseISO(v), "MMM d")}
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              width={40}
              domain={[0, "auto"]}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(v) => format(parseISO(v as string), "EEEE, MMM d, yyyy")}
                  formatter={(value, name) => (
                    <div className="flex items-center justify-between gap-8">
                      <span className="text-muted-foreground">
                        {chartConfig[name as keyof typeof chartConfig]?.label ?? name}
                      </span>
                      <span className="font-mono font-medium tabular-nums">
                        {Number(value).toLocaleString()} µg/m³
                      </span>
                    </div>
                  )}
                />
              }
            />
            <Area dataKey="maxPm25" type="monotone" fill="transparent" stroke="var(--color-maxPm25)" strokeWidth={1} strokeDasharray="4 2" strokeOpacity={0.4} dot={false} />
            <Area dataKey="minPm25" type="monotone" fill="transparent" stroke="var(--color-minPm25)" strokeWidth={1} strokeDasharray="4 2" strokeOpacity={0.4} dot={false} />
            <Area dataKey="avgPm25" type="monotone" fill="url(#fillPm25Avg)" stroke="var(--color-avgPm25)" strokeWidth={2} dot={false} />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
