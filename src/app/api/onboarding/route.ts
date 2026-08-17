import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

export async function POST(request: Request) {
  const body = await request.json();
  const { businessName, ownerName, email } = body;
  if (!businessName || !ownerName || !email)
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });

  try {
    const result = await prisma.$transaction(async (tx) => {
      const business = await tx.business.create({
        data: { name: businessName },
      });
      const user = await tx.user.create({
        data: {
          businessId: business.id,
          name: ownerName,
          email,
          role: "owner",
        },
      });
      return { business, user };
    });

    const res = NextResponse.json({ ok: true });
    // set simple session cookie with user id
    res.cookies.set("session", String(result.user.id), {
      httpOnly: true,
      path: "/",
    });
    return res;
  } catch (err: any) {
    console.error(err);
    return NextResponse.json(
      { error: "Failed to create account" },
      { status: 500 },
    );
  }
}
