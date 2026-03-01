import { Task, Workflow } from "@514labs/moose-lib";
import { AirQualityMeasurement, AirQualityStream } from "../ingest/models";

const AIRGRADIENT_API_URL =
  "https://api.airgradient.com/public/api/v1/locations/174462/measures/current?token=31deb3f3-cc93-45db-be09-3e026a4a0942";

interface AirGradientApiResponse {
  locationId: number;
  locationName: string;
  locationType: string;
  latitude: number | null;
  longitude: number | null;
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
}

function mapApiResponse(raw: AirGradientApiResponse): AirQualityMeasurement {
  return {
    locationId: raw.locationId,
    locationName: raw.locationName,
    locationType: raw.locationType,
    latitude: raw.latitude,
    longitude: raw.longitude,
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

const pollAirQuality = new Task<null, void>("poll_air_quality", {
  run: async () => {
    const response = await fetch(AIRGRADIENT_API_URL);

    if (!response.ok) {
      throw new Error(
        `AirGradient API returned ${response.status}: ${response.statusText}`,
      );
    }

    const raw: AirGradientApiResponse = await response.json();
    const measurement = mapApiResponse(raw);

    await AirQualityStream.send(measurement);
    console.log(
      `[AirQuality] Polled measurement for location ${measurement.locationId} at ${measurement.timestamp.toISOString()}`,
    );
  },
  retries: 3,
  timeout: "30s",
});

export const airQualityPollingWorkflow = new Workflow(
  "air_quality_polling",
  {
    startingTask: pollAirQuality,
    schedule: "* * * * *",
    timeout: "1m",
    retries: 2,
  },
);
