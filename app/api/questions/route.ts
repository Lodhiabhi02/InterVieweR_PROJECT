import { NextResponse } from "next/server";
import clientPromise from "@/lib/database/mongodb";

import path from "path";
import { loadQuestions } from "@/utils/csv-loader";

export async function GET() {
  try {
    console.log("🔍 Starting GET request to /api/questions");
    console.log("📡 Attempting MongoDB connection...");

    const client = await clientPromise;
    console.log("✅ MongoDB connected successfully");

    const db = client.db("rag-knowledge-base");
    const collection = db.collection("leetcode_questions");

    // Check if collection is empty
    const count = await collection.countDocuments();
    console.log(`📊 Total questions in DB: ${count}`);

    if (count === 0) {
      console.log("📥 Questions collection is empty, loading from CSV...");
      const questions = await loadQuestions();
      console.log(`📋 CSV loaded: ${questions.length} questions`);

      if (questions.length > 0) {
        const result = await collection.insertMany(questions);
        console.log(
          `✅ Successfully inserted ${result.insertedCount} questions from CSV`,
        );
      }
    }

    // Fetch questions with Google company tag and medium difficulty
    const questions = await collection
      .find({
        Companies: { $regex: /google/i }, // Case-insensitive search for 'google'
        difficulty: "Medium",
      })
      .limit(5)
      .toArray();

    console.log(
      `🎯 Returning ${questions.length} filtered Google medium questions`,
    );

    return NextResponse.json(questions);
  } catch (error) {
    console.error("❌ ERROR in /api/questions:", error);
    console.error("Error details:", {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    return NextResponse.json(
      { error: "Failed to fetch questions", details: String(error) },
      { status: 500 },
    );
  }
}
