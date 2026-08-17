import { NextResponse } from "next/server";
import { seedDemoData } from "../../../../lib/demo";

export async function POST() {
  try {
    const result = await seedDemoData();
    const res = NextResponse.json({ ok: true, ...result });
    // also set a client visible cookie (non-httpOnly) for demo UI
    res.cookies.set("demoMode", "1", { path: "/" });
    return res;
  } catch (err: any) {
    console.error(err);
    return NextResponse.json(
      { error: "Failed to seed demo data" },
      { status: 500 },
    );
  }
}
