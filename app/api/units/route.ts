import { NextRequest, NextResponse } from "next/server";
import { apiClient } from "@/lib/api";

function getTokenFromHeader(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  return authHeader.substring(7);
}

export async function GET(request: NextRequest) {
  try {
    const token = getTokenFromHeader(request);
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const response = await apiClient.getUnits(token);

    if (!response.success) {
      return NextResponse.json(
        { error: response.message || "Failed to fetch units" },
        { status: 500 }
      );
    }

    return NextResponse.json({ units: response.units });
  } catch (error) {
    console.error("Get units error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
