import { getStationDetails } from "@/lib/providers";
import { DataError } from "@/lib/water-data";

export async function GET(request: Request, context: { params: Promise<{ stationId: string }> }) {
  const { stationId } = await context.params;
  const range = new URL(request.url).searchParams.get("hours") ?? "24";
  try {
    if (range !== "24" && range !== "168") {
      throw new DataError("Trend range must be 24 or 168 hours.", 400);
    }
    const result = await getStationDetails(stationId, Number(range));
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Station request failed", error);
    return Response.json(
      { error: error instanceof DataError ? error.message : "Station data could not be loaded. Please try again." },
      { status: error instanceof DataError ? error.status : 500 },
    );
  }
}
