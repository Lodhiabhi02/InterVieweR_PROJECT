import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
const dbName = process.env.MONGODB_DB_NAME || "company_knowledge";

let client: MongoClient;
let clientPromise: Promise<MongoClient>;

if (!uri) {
  throw new Error("Please define the MONGODB_URI environment variable");
}

// Add proper typing for the global variable
declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

if (process.env.NODE_ENV === "development") {
  // In development mode, use a global variable so that the value
  // is preserved across module reloads caused by HMR (Hot Module Replacement).
  if (!global._mongoClientPromise) {
    console.log("🔄 Initializing MongoDB connection (development mode)...");
    console.log("📍 Connection URI:", uri);
    client = new MongoClient(uri);
    global._mongoClientPromise = client.connect().catch((err) => {
      console.error("❌ MongoDB connection failed:", err.message);
      throw err;
    });
  }
  clientPromise = global._mongoClientPromise;
} else {
  // In production mode, it's best to not use a global variable.
  console.log("🔄 Initializing MongoDB connection (production mode)...");
  client = new MongoClient(uri);
  clientPromise = client.connect().catch((err) => {
    console.error("❌ MongoDB connection failed:", err.message);
    throw err;
  });
}

export async function getMongoDb() {
  const client = await clientPromise;
  console.log("Connected to MongoDB"); // Log the successfu
  return client.db(dbName);
}

export default clientPromise;
