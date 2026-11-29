import { getConditions } from "@/lib/providers";
import { DataError } from "@/lib/water-data";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  try {
    const result = await getConditions(params);
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Conditions request failed", error);
    return Response.json(
      { error: error instanceof DataError ? error.message : "Conditions could not be loaded. Please try again." },
      { status: error instanceof DataError ? error.status : 500 },
    );
  }
}
