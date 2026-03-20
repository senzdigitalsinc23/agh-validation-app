import { NextRequest, NextResponse } from "next/server";
import { apiClient } from "@/lib/api";

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    console.log("Login attempt for:", email);
    console.log("API URL:", process.env.NEXT_PUBLIC_API_URL);

    // Call PHP API
    const response = await apiClient.login(email, password);

    console.log("API Response:", response);

    if (!response.success) {
      return NextResponse.json(
        { error: response.message || "Invalid credentials" },
        { status: 401 }
      );
    }

    return NextResponse.json({
      token: response.token,
      user: response.user,
    });
  } catch (error) {
    console.error("Login error details:", error);
    if (error instanceof Error) {
      console.error("Error message:", error.message);
      console.error("Error stack:", error.stack);
    }
    return NextResponse.json(
      { error: "Internal server error: " + (error instanceof Error ? error.message : "Unknown error") },
      { status: 500 }
    );
  }
}
