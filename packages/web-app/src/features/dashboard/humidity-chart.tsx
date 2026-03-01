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
  avgHumidity: { label: "Avg Humidity", color: "var(--chart-2)" },
  minHumidity: { label: "Min", color: "var(--chart-3)" },
  maxHumidity: { label: "Max", color: "var(--chart-5)" },
} satisfies ChartConfig;

export function HumidityChart({ data }: { data: DailyReading[] }) {
  const latestAvg = data.length > 0 ? data[data.length - 1].avgHumidity : null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-baseline gap-3">
          Relative Humidity
          {latestAvg !== null && (
            <span className="text-sm font-normal text-muted-foreground">
              Latest:{" "}
              <span className="font-medium text-foreground">
                {latestAvg}%
              </span>
            </span>
          )}
        </CardTitle>
        <CardDescription>Daily avg / min / max (%)</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[300px] w-full">
          <AreaChart
            data={data}
            margin={{ top: 4, right: 4, bottom: 0, left: 0 }}
          >
            <defs>
              <linearGradient id="fillHumAvg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-avgHumidity)" stopOpacity={0.3} />
                <stop offset="100%" stopColor="var(--color-avgHumidity)" stopOpacity={0.02} />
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
              domain={[0, 100]}
              tickFormatter={(v) => `${v}%`}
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
                        {Number(value).toLocaleString()}%
                      </span>
                    </div>
                  )}
                />
              }
            />
            <Area dataKey="maxHumidity" type="monotone" fill="transparent" stroke="var(--color-maxHumidity)" strokeWidth={1} strokeDasharray="4 2" strokeOpacity={0.4} dot={false} />
            <Area dataKey="minHumidity" type="monotone" fill="transparent" stroke="var(--color-minHumidity)" strokeWidth={1} strokeDasharray="4 2" strokeOpacity={0.4} dot={false} />
            <Area dataKey="avgHumidity" type="monotone" fill="url(#fillHumAvg)" stroke="var(--color-avgHumidity)" strokeWidth={2} dot={false} />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
