import {
  AirQualityMeasurement,
} from "../app/ingest/models";

const AIRGRADIENT_API_BASE =
  "https://api.airgradient.com/public/api/v1/locations/174462/measures/past";
const API_TOKEN = "31deb3f3-cc93-45db-be09-3e026a4a0942";

const CLICKHOUSE_URL = "http://localhost:18123";
const CLICKHOUSE_DB = "local";
const CLICKHOUSE_USER = "panda";
const CLICKHOUSE_PASSWORD = "pandapass";
const TABLE_NAME = "air_quality_measurements";

const BACKFILL_DAYS = 150;
const BATCH_SIZE_DAYS = 1;
const REQUEST_DELAY_MS = 200;

interface AirGradientHistoricalRecord {
  locationId: number;
  locationName: string;
  pm01: number;
  pm02: number;
  pm10: number;
  pm01_corrected: number;
  pm02_corrected: number;
  pm10_corrected: number;
  pm003Count: number;
  atmp: number;
  rhum: number;
  rco2: number;
  atmp_corrected: number;
  rhum_corrected: number;
  rco2_corrected: number;
  tvoc: number;
  tvocIndex: number;
  noxIndex: number;
  wifi: number;
  timestamp: string;
  serialno: string;
  model: string;
  firmwareVersion: string;
  datapoints: string;
}

function mapHistoricalRecord(
  raw: AirGradientHistoricalRecord,
): AirQualityMeasurement {
  return {
    locationId: raw.locationId,
    locationName: raw.locationName,
    locationType: "indoor",
    latitude: null,
    longitude: null,
    pm01: raw.pm01,
    pm02: raw.pm02,
    pm10: raw.pm10,
    pm01Corrected: raw.pm01_corrected,
    pm02Corrected: raw.pm02_corrected,
    pm10Corrected: raw.pm10_corrected,
    pm003Count: raw.pm003Count,
    atmp: raw.atmp,
    rhum: raw.rhum,
    rco2: raw.rco2,
    atmpCorrected: raw.atmp_corrected,
    rhumCorrected: raw.rhum_corrected,
    rco2Corrected: raw.rco2_corrected,
    tvoc: raw.tvoc,
    tvocIndex: raw.tvocIndex,
    noxIndex: raw.noxIndex,
    wifi: raw.wifi,
    timestamp: new Date(raw.timestamp),
    serialno: raw.serialno,
    model: raw.model,
    firmwareVersion: raw.firmwareVersion,
  };
}

async function fetchDay(
  from: Date,
  to: Date,
): Promise<AirGradientHistoricalRecord[]> {
  const url = `${AIRGRADIENT_API_BASE}?token=${API_TOKEN}&from=${from.toISOString()}&to=${to.toISOString()}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(
      `API error ${response.status}: ${response.statusText} for ${from.toISOString().slice(0, 10)}`,
    );
  }

  return response.json();
}

function formatTimestamp(d: Date): string {
  return d.toISOString().replace("T", " ").replace("Z", "").replace(/\.\d{3}$/, "");
}

async function insertBatch(records: AirQualityMeasurement[]): Promise<void> {
  if (records.length === 0) return;

  const jsonLines = records
    .map((r) =>
      JSON.stringify({
        ...r,
        timestamp:
          r.timestamp instanceof Date
            ? formatTimestamp(r.timestamp)
            : r.timestamp,
      }),
    )
    .join("\n");

  const query = `INSERT INTO ${TABLE_NAME} FORMAT JSONEachRow`;
  const url = `${CLICKHOUSE_URL}/?database=${CLICKHOUSE_DB}&query=${encodeURIComponent(query)}`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "X-ClickHouse-User": CLICKHOUSE_USER,
      "X-ClickHouse-Key": CLICKHOUSE_PASSWORD,
      "Content-Type": "application/json",
    },
    body: jsonLines,
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`ClickHouse insert failed (${response.status}): ${body}`);
  }
}

async function queryClickHouse(sql: string): Promise<string> {
  const url = `${CLICKHOUSE_URL}/?database=${CLICKHOUSE_DB}`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "X-ClickHouse-User": CLICKHOUSE_USER,
      "X-ClickHouse-Key": CLICKHOUSE_PASSWORD,
    },
    body: sql,
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`ClickHouse query failed (${response.status}): ${body}`);
  }

  return response.text();
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchAndInsertDay(
  dayStart: Date,
  dayEnd: Date,
): Promise<number> {
  const rawRecords = await fetchDay(dayStart, dayEnd);
  const records = rawRecords.map(mapHistoricalRecord);

  if (records.length > 0) {
    await insertBatch(records);
  }

  return records.length;
}

async function validateSingleDay(): Promise<void> {
  console.log("=== Validation: inserting 1 day to verify pipeline ===\n");

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  yesterday.setUTCHours(0, 0, 0, 0);
  const yesterdayEnd = new Date(yesterday);
  yesterdayEnd.setDate(yesterdayEnd.getDate() + 1);

  const dateLabel = yesterday.toISOString().slice(0, 10);

  const countBefore = (
    await queryClickHouse(
      `SELECT count() FROM ${TABLE_NAME} WHERE toDate(timestamp) = '${dateLabel}'`,
    )
  ).trim();

  console.log(`  Rows in ClickHouse for ${dateLabel} before insert: ${countBefore}`);

  const inserted = await fetchAndInsertDay(yesterday, yesterdayEnd);
  console.log(`  Fetched and inserted ${inserted} records for ${dateLabel}`);

  const countAfter = (
    await queryClickHouse(
      `SELECT count() FROM ${TABLE_NAME} WHERE toDate(timestamp) = '${dateLabel}'`,
    )
  ).trim();

  console.log(`  Rows in ClickHouse for ${dateLabel} after insert:  ${countAfter}`);

  if (inserted > 0 && Number(countAfter) === 0) {
    throw new Error(
      "Validation failed: inserted records but nothing found in ClickHouse",
    );
  }

  const sample = await queryClickHouse(
    `SELECT timestamp, locationId, rco2, pm02Corrected, atmp FROM ${TABLE_NAME} WHERE toDate(timestamp) = '${dateLabel}' ORDER BY timestamp LIMIT 3 FORMAT Pretty`,
  );
  console.log(`\n  Sample rows:\n${sample}`);

  console.log("=== Validation passed ===\n");
}

async function backfillAll(): Promise<void> {
  const now = new Date();
  const startDate = new Date(now);
  startDate.setDate(startDate.getDate() - BACKFILL_DAYS);
  startDate.setUTCHours(0, 0, 0, 0);

  console.log(`=== Backfilling ${BACKFILL_DAYS} days of air quality data ===`);
  console.log(`  From: ${startDate.toISOString().slice(0, 10)}`);
  console.log(`  To:   ${now.toISOString().slice(0, 10)}`);
  console.log();

  let totalRecords = 0;
  let dayCount = 0;

  const current = new Date(startDate);

  while (current < now) {
    const dayStart = new Date(current);
    const dayEnd = new Date(current);
    dayEnd.setDate(dayEnd.getDate() + BATCH_SIZE_DAYS);
    if (dayEnd > now) dayEnd.setTime(now.getTime());

    const dateLabel = dayStart.toISOString().slice(0, 10);

    try {
      const count = await fetchAndInsertDay(dayStart, dayEnd);
      totalRecords += count;

      if (count > 0) {
        console.log(
          `  ${dateLabel}  ${String(count).padStart(4)} records  (total: ${totalRecords})`,
        );
      } else {
        console.log(`  ${dateLabel}     0 records  (no data)`);
      }
    } catch (error) {
      console.error(
        `  ${dateLabel}  ERROR: ${error instanceof Error ? error.message : error}`,
      );
    }

    dayCount++;
    current.setDate(current.getDate() + BATCH_SIZE_DAYS);

    if (current < now) {
      await sleep(REQUEST_DELAY_MS);
    }
  }

  console.log();

  const totalInCH = (
    await queryClickHouse(`SELECT count() FROM ${TABLE_NAME}`)
  ).trim();
  console.log(
    `Done. Inserted ${totalRecords} records over ${dayCount} days. Total rows in ClickHouse: ${totalInCH}`,
  );
}

async function main() {
  await validateSingleDay();
  await backfillAll();
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
