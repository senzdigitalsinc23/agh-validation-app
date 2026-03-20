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

    const { searchParams } = new URL(request.url);
    const month = searchParams.get("month");
    const year = searchParams.get("year");

    if (!month || !year) {
      return NextResponse.json(
        { error: "Month and year are required" },
        { status: 400 }
      );
    }

    const response = await apiClient.getValidations(token, month, parseInt(year));

    if (!response.success) {
      return NextResponse.json(
        { error: response.message || "Failed to fetch validations" },
        { status: 500 }
      );
    }

    return NextResponse.json({ validations: response.validations });
  } catch (error) {
    console.error("Get validations error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const token = getTokenFromHeader(request);
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { staffIds, month, year } = await request.json();

    if (!staffIds || !Array.isArray(staffIds) || staffIds.length === 0) {
      return NextResponse.json(
        { error: "Staff IDs are required" },
        { status: 400 }
      );
    }

    const response = await apiClient.validateStaff(token, {
      staffIds,
      month,
      year,
    });

    if (!response.success) {
      return NextResponse.json(
        { error: response.message || "Failed to validate staff" },
        { status: 400 }
      );
    }

    return NextResponse.json({ message: "Staff validated successfully" });
  } catch (error) {
    console.error("Validate staff error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
