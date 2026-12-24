import { db, dbReady } from "@/db";
import { analyses } from "@/db/schema";
import { desc } from "drizzle-orm";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  await dbReady;
  const rows = await db.select().from(analyses).orderBy(desc(analyses.createdAt)).limit(30);
  return NextResponse.json({ analyses: rows });
}
