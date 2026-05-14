import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const code = params.get("code");

  console.log("Authorization code:", code);

  if (!code) {
    return NextResponse.json({ error: "Authorization code not found" }, { status: 400 });
  }

  try {
    const tokenRes = await fetch(
      `${process.env.NEXT_PUBLIC_CANVAS_BASE_URL}/login/oauth2/token`,
      {
      method: "POST",
      headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: process.env.NEXT_PUBLIC_CANVAS_CLIENT_ID!,
      client_secret: process.env.NEXT_PUBLIC_CANVAS_CLIENT_SECRET!,
      redirect_uri: process.env.NEXT_PUBLIC_CANVAS_REDIRECT_URI!,
      code,
      }),
      }
      );
      
      if (!tokenRes.ok) {
      const error = await tokenRes.json();
      console.error("Token exchange error:", error);
      throw new Error("Failed to fetch access token");
      }
      
      const tokenData = await tokenRes.json();
      

    // const accessToken = tokenResponse.data.access_token;
    console.log("Access token:", "accessToken");

    return NextResponse.json({ accessToken:tokenData  });
  } catch (error: unknown) {
    console.error("Error while fetching access token:", error);
    return NextResponse.json(
      { error: "Failed to get access token" },
      { status: 500 }
    );
  }
}
