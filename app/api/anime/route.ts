import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";

import { getDb } from "@/lib/mongodb";

export const dynamic = "force-dynamic";

type AnimeStatus = "ongoing" | "finished";

type AnimeRecord = {
  _id: ObjectId;
  animeName: string;
  status: AnimeStatus;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
};

type AnimeInsert = Omit<AnimeRecord, "_id">;

function serializeAnime(anime: AnimeRecord) {
  return {
    id: anime._id.toString(),
    animeName: anime.animeName,
    status: anime.status,
    notes: anime.notes ?? "",
  };
}

function isAnimeStatus(value: unknown): value is AnimeStatus {
  return value === "ongoing" || value === "finished";
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export async function GET(request: Request) {
  const db = await getDb();
  const search = new URL(request.url).searchParams.get("search")?.trim() ?? "";
  const filter = search
    ? { animeName: { $regex: escapeRegExp(search), $options: "i" } }
    : {};

  const anime = await db
    .collection<AnimeRecord>("anime")
    .find(filter)
    .sort({ animeName: 1 })
    .toArray();

  return NextResponse.json({ anime: anime.map(serializeAnime) });
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    animeName?: unknown;
    status?: unknown;
    notes?: unknown;
  } | null;

  const animeName =
    typeof body?.animeName === "string" ? body.animeName.trim() : "";
  const status = isAnimeStatus(body?.status) ? body.status : "ongoing";
  const notes = typeof body?.notes === "string" ? body.notes.trim() : "";

  if (!animeName) {
    return NextResponse.json(
      { message: "Anime name is required." },
      { status: 400 },
    );
  }

  const db = await getDb();
  const result = await db.collection<AnimeInsert>("anime").insertOne({
    animeName,
    status,
    notes,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const createdAnime = await db
    .collection<AnimeRecord>("anime")
    .findOne({ _id: result.insertedId });

  return NextResponse.json(
    { anime: createdAnime ? serializeAnime(createdAnime) : null },
    { status: 201 },
  );
}
