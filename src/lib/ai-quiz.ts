import { createServerFn } from "@tanstack/react-start";
import type { Difficulty, Question } from "@/lib/questions";

export const generateAIQuiz = createServerFn({ method: "POST" })
  .inputValidator((data: { topic: string; difficulty: Difficulty }) => data)
  .handler(async ({ data }): Promise<Question[]> => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is missing in environment variables.");
    }

    const prompt = `Generate 8 multiple-choice quiz questions about "${data.topic}" at ${data.difficulty} difficulty level.
Return ONLY a valid JSON array (no markdown, no backticks) where each item has:
- "q": string (the question)
- "options": array of 4 distinct option strings
- "answer": number (0, 1, 2, or 3 indicating the index of the correct option)
- "explain": string (brief 1-sentence explanation of why the answer is correct)`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" },
        }),
      }
    );

    if (!res.ok) {
      throw new Error("Failed to generate AI quiz. Please try again.");
    }

    const json = await res.json();
    const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text ?? "[]";
    const parsed = JSON.parse(rawText) as Question[];

    return parsed.filter(
      (item) =>
        typeof item.q === "string" &&
        Array.isArray(item.options) &&
        item.options.length === 4 &&
        typeof item.answer === "number"
    );
  });
