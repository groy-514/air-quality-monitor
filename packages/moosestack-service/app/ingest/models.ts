import { OlapTable, ClickHouseEngines, Stream } from "@514labs/moose-lib";

export interface AirQualityMeasurement {
  locationId: number;
  locationName: string;
  locationType: string;
  latitude: number | null;
  longitude: number | null;

  // Raw particulate matter (µg/m³)
  pm01: number;
  pm02: number;
  pm10: number;

  // Corrected particulate matter (µg/m³)
  pm01Corrected: number;
  pm02Corrected: number;
  pm10Corrected: number;

  // 0.3µm particle count per dL
  pm003Count: number;

  // Ambient conditions
  atmp: number;
  rhum: number;
  rco2: number;

  // Corrected ambient conditions
  atmpCorrected: number;
  rhumCorrected: number;
  rco2Corrected: number;

  // VOC & NOx indices
  tvoc: number;
  tvocIndex: number;
  noxIndex: number;

  // Connectivity
  wifi: number;

  // Device metadata
  timestamp: Date;
  serialno: string;
  model: string;
  firmwareVersion: string;
}

export const AirQualityTable = new OlapTable<AirQualityMeasurement>(
  "air_quality_measurements",
  {
    engine: ClickHouseEngines.ReplacingMergeTree,
    orderByFields: ["locationId", "serialno", "timestamp"],
    ver: "timestamp",
  },
);

export const AirQualityStream = new Stream<AirQualityMeasurement>(
  "air_quality_stream",
);

AirQualityStream.addConsumer(async (record) => {
  await AirQualityTable.insert([record]);
});
