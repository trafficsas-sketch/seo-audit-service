import { NextRequest, NextResponse } from "next/server";
import { scanURL } from "./scanner";
import type { ScanRequest, ScanResponse } from "./scanner";

// Vercel Hobby: 10s, Pro: 60s
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const body: ScanRequest = await request.json();
    
    if (!body.url) {
      return NextResponse.json(
        { error: "URL is required" },
        { status: 400 }
      );
    }

    const depth = Math.min(body.depth || 1, 5); // Limit to 5 pages for serverless
    console.log("Starting scan:", body.url, "depth:", depth);

    const result: ScanResponse = await scanURL(body.url, depth);

    console.log("Scan result:", result.status, result.error);

    if (result.status === "failed") {
      return NextResponse.json(
        { error: result.error || "Scan failed" },
        { status: 500 }
      );
    }

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Route error:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 }
    );
  }
}
