import { NextResponse } from "next/server";

const CLICKHOUSE_URL = "http://localhost:18123";
const CLICKHOUSE_DB = "local";
const CLICKHOUSE_USER = "panda";
const CLICKHOUSE_PASSWORD = "pandapass";

async function queryClickHouse<T>(sql: string): Promise<T[]> {
  const url = `${CLICKHOUSE_URL}/?database=${CLICKHOUSE_DB}`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "X-ClickHouse-User": CLICKHOUSE_USER,
      "X-ClickHouse-Key": CLICKHOUSE_PASSWORD,
    },
    body: `${sql} FORMAT JSONEachRow`,
    cache: "no-store",
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`ClickHouse query failed (${response.status}): ${body}`);
  }

  const text = await response.text();
  if (!text.trim()) return [];

  return text
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
}

interface DailyRow {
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

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const days = Math.min(Number(searchParams.get("days") || 100), 365);

  try {
    const rows = await queryClickHouse<DailyRow>(`
      SELECT
        toDate(timestamp) AS date,
        round(avg(rco2), 1) AS avgCo2,
        round(min(rco2), 1) AS minCo2,
        round(max(rco2), 1) AS maxCo2,
        round(avg(atmpCorrected), 1) AS avgTemp,
        round(min(atmpCorrected), 1) AS minTemp,
        round(max(atmpCorrected), 1) AS maxTemp,
        round(avg(rhumCorrected), 1) AS avgHumidity,
        round(min(rhumCorrected), 1) AS minHumidity,
        round(max(rhumCorrected), 1) AS maxHumidity,
        round(avg(pm02Corrected), 2) AS avgPm25,
        round(min(pm02Corrected), 2) AS minPm25,
        round(max(pm02Corrected), 2) AS maxPm25,
        count() AS readings
      FROM air_quality_measurements
      WHERE timestamp >= now() - INTERVAL ${days} DAY
      GROUP BY date
      ORDER BY date
    `);

    return NextResponse.json(rows);
  } catch (error) {
    console.error("ClickHouse query error:", error);
    return NextResponse.json(
      { error: "Failed to fetch air quality data" },
      { status: 500 },
    );
  }
}
