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

    const response = await apiClient.getStaff(token);

    if (!response.success) {
      return NextResponse.json(
        { error: response.message || "Failed to fetch staff" },
        { status: 500 }
      );
    }

    return NextResponse.json({ staff: response.staff });
  } catch (error) {
    console.error("Get staff error:", error);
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

    const { name, email, password, unitId } = await request.json();

    const response = await apiClient.createStaff(token, {
      name,
      email,
      password,
      unitId,
    });

    if (!response.success) {
      return NextResponse.json(
        { error: response.message || "Failed to create staff" },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { message: "Staff created successfully", staff: response.staff },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create staff error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
