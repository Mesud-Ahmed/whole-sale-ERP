import { NextResponse } from "next/server";
import { clearDemoData } from "../../../../lib/demo";

export async function POST() {
  try {
    const result = await clearDemoData();
    const res = NextResponse.json({ ok: true, ...result });
    res.cookies.set("demoMode", "", { path: "/", maxAge: 0 });
    return res;
  } catch (err: any) {
    console.error(err);
    return NextResponse.json(
      { error: "Failed to clear demo data" },
      { status: 500 },
    );
  }
}
