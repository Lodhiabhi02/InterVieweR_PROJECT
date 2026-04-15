import fs from "fs/promises";
import path from "path";
export interface LeetCodeQuestion {
  id: number;
  qid: number;
  title: string;
  title_slug: string;
  difficulty: string;
  acceptance_rate: number;
  topic_tags: string[];
  question_body: string;
  examples: any[];
  constraints: string[];
  follow_up: string;
  Companies: string;
}
export async function loadQuestions(): Promise<LeetCodeQuestion[]> {
  try {
    const csvPath = path.join(
      process.cwd(),
      "public",
      "leetcode_questions_with_companies.csv",
    );
    const fileContent = await fs.readFile(csvPath, "utf-8");

    // Split by newlines and manually parse CSV to handle complex quotes
    const lines = fileContent.split("\n").filter((line) => line.trim());
    const headers = lines[0].split(",").map((h) => h.trim());

    const records = lines.slice(1).map((line) => {
      const values: any = {};
      let current = "";
      let inQuotes = false;
      let fieldIndex = 0;

      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        const nextChar = line[i + 1];

        if (char === '"') {
          if (inQuotes && nextChar === '"') {
            current += '"';
            i++;
          } else {
            inQuotes = !inQuotes;
          }
        } else if (char === "," && !inQuotes) {
          values[headers[fieldIndex]] = current.trim().replace(/^"|"$/g, "");
          current = "";
          fieldIndex++;
        } else {
          current += char;
        }
      }

      // Add last field
      if (fieldIndex < headers.length) {
        values[headers[fieldIndex]] = current.trim().replace(/^"|"$/g, "");
      }

      return values;
    });

    const questions = records
      .map((record: any) => {
        try {
          // Parse topic tags
          const topic_tags = record.topic_tags
            ? JSON.parse(record.topic_tags.replace(/'/g, '"'))
            : [];

          // Parse examples
          let examples = [];
          if (record.examples) {
            try {
              examples = JSON.parse(record.examples.replace(/'/g, '"'));
            } catch (e) {
              examples = [];
            }
          }

          // Parse constraints
          const constraints = record.constraints
            ? JSON.parse(record.constraints.replace(/'/g, '"'))
            : [];

          return {
            id: record.id,
            qid: record.qid,
            title: record.title,
            title_slug: record.title_slug,
            difficulty: record.difficulty,
            acceptance_rate: record.acceptance_rate,
            topic_tags,
            question_body: record.question_body,
            examples: Array.isArray(examples)
              ? examples.map((ex: any) => ({
                  input: ex.input || "",
                  output: ex.output || "",
                  explanation: ex.explanation || "",
                }))
              : [],
            constraints,
            follow_up: record.follow_up || "",
            Companies: record.Companies || "",
          };
        } catch (error) {
          console.error("Error processing record:", record);
          return null;
        }
      })
      .filter((q) => q !== null)
      .sort((a, b) => a.qid - b.qid);

    console.log(
      `✅ Successfully loaded ${questions.length} questions from CSV`,
    );
    return questions;
  } catch (error) {
    console.error("Error loading questions:", error);
    return [];
  }
}
