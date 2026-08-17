import { prisma } from "./prisma";

export async function getUserFromSessionCookie(cookieHeader?: string | null) {
  if (!cookieHeader) return null;
  const match = cookieHeader.match(/(?:^|; )session=([^;]+)/);
  if (!match) return null;
  const userId = Number(decodeURIComponent(match[1]));
  if (Number.isNaN(userId)) return null;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  return user;
}
