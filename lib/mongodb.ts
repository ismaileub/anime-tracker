import { MongoClient, type Db } from "mongodb";

const globalForMongo = globalThis as typeof globalThis & {
  mongoClientPromise?: Promise<MongoClient>;
};

let client: MongoClient | null = null;

export async function getDb(): Promise<Db> {
  const mongoUrl = process.env.DB_URL;

  if (!mongoUrl) {
    throw new Error("Missing DB_URL environment variable");
  }

  if (!client) {
    client = new MongoClient(mongoUrl);
  }

  const mongoClientPromise =
    globalForMongo.mongoClientPromise ?? client.connect();

  if (process.env.NODE_ENV !== "production") {
    globalForMongo.mongoClientPromise = mongoClientPromise;
  }

  const connectedClient = await mongoClientPromise;
  return connectedClient.db();
}
