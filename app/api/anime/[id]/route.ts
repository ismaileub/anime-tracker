import { ObjectId } from "mongodb";
import { NextResponse } from "next/server";

import { getDb } from "@/lib/mongodb";

type AnimeStatus = "ongoing" | "finished";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

type AnimeRecord = {
  _id: ObjectId;
  animeName: string;
  status: AnimeStatus;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
};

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

function isValidObjectId(id: string) {
  return ObjectId.isValid(id);
}

export async function PUT(request: Request, { params }: RouteContext) {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return NextResponse.json({ message: "Invalid anime id." }, { status: 400 });
  }

  const body = (await request.json().catch(() => null)) as {
    animeName?: unknown;
    status?: unknown;
    notes?: unknown;
  } | null;

  const updates: Partial<Pick<AnimeRecord, "animeName" | "status" | "notes">> =
    {};

  if (typeof body?.animeName === "string") {
    const animeName = body.animeName.trim();

    if (!animeName) {
      return NextResponse.json(
        { message: "Anime name is required." },
        { status: 400 },
      );
    }

    updates.animeName = animeName;
  }

  if (isAnimeStatus(body?.status)) {
    updates.status = body.status;
  }

  if (typeof body?.notes === "string") {
    updates.notes = body.notes.trim();
  }

  if (!Object.keys(updates).length) {
    return NextResponse.json(
      { message: "Nothing to update." },
      { status: 400 },
    );
  }

  const db = await getDb();
  const collection = db.collection<AnimeRecord>("anime");

  const existingAnime = await collection.findOne({ _id: new ObjectId(id) });

  if (!existingAnime) {
    return NextResponse.json({ message: "Anime not found." }, { status: 404 });
  }

  const updated = await collection.findOneAndUpdate(
    { _id: new ObjectId(id) },
    {
      $set: {
        animeName: updates.animeName ?? existingAnime.animeName,
        status: updates.status ?? existingAnime.status,
        notes: updates.notes ?? existingAnime.notes ?? "",
        updatedAt: new Date(),
      },
    },
    { returnDocument: "after" },
  );

  if (!updated) {
    return NextResponse.json({ message: "Anime not found." }, { status: 404 });
  }

  return NextResponse.json({ anime: serializeAnime(updated) });
}

export async function DELETE(_request: Request, { params }: RouteContext) {
  const { id } = await params;

  if (!isValidObjectId(id)) {
    return NextResponse.json({ message: "Invalid anime id." }, { status: 400 });
  }

  const db = await getDb();
  const result = await db
    .collection<AnimeRecord>("anime")
    .deleteOne({ _id: new ObjectId(id) });

  if (!result.deletedCount) {
    return NextResponse.json({ message: "Anime not found." }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
