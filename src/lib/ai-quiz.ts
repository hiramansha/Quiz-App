import { createServerFn } from "@tanstack/react-start";
import { SUBJECTS, shuffle, type Difficulty, type Question } from "@/lib/questions";

// Topic keyword ko Open Trivia DB category ID se match karne ke liye
function matchCategory(topic: string): number | null {
  const t = topic.toLowerCase();
  if (t.includes("science") || t.includes("mdcat") || t.includes("bio") || t.includes("chem") || t.includes("phys")) return 17;
  if (t.includes("computer") || t.includes("it") || t.includes("code") || t.includes("react") || t.includes("js") || t.includes("tech")) return 18;
  if (t.includes("math") || t.includes("algebra") || t.includes("calc")) return 19;
  if (t.includes("sport") || t.includes("cricket") || t.includes("football")) return 21;
  if (t.includes("history") || t.includes("war")) return 23;
  if (t.includes("geo") || t.includes("world") || t.includes("capital")) return 22;
  if (t.includes("book") || t.includes("english") || t.includes("literature")) return 10;
  if (t.includes("movie") || t.includes("film")) return 11;
  if (t.includes("music")) return 12;
  if (t.includes("animal")) return 27;
  return null;
}

function decodeHtml(str: string): string {
  return str
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&ldquo;/g, '"')
    .replace(/&rdquo;/g, '"')
    .replace(/&rsquo;/g, "'");
}

export const generateAIQuiz = createServerFn({ method: "POST" })
  .inputValidator((data: { topic: string; difficulty: Difficulty }) => data)
  .handler(async ({ data }): Promise<Question[]> => {
    const apiKey = process.env.GEMINI_API_KEY;

    // 1. Agar Vercel par GEMINI_API_KEY lagi ho to Gemini use karein
    if (apiKey) {
      try {
        const prompt = `Generate 8 multiple-choice quiz questions about "${data.topic}" at ${data.difficulty} difficulty level.
Return ONLY a valid JSON array (no markdown, no backticks) where each item has:
- "q": string
- "options": array of 4 distinct option strings
- "answer": number (0, 1, 2, or 3)
- "explain": string (1-sentence explanation)`;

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

        if (res.ok) {
          const json = await res.json();
          const rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text ?? "[]";
          const parsed = JSON.parse(rawText) as Question[];
          const valid = parsed.filter(
            (item) =>
              typeof item.q === "string" &&
              Array.isArray(item.options) &&
              item.options.length === 4 &&
              typeof item.answer === "number"
          );
          if (valid.length > 0) return valid;
        }
      } catch {
        // Fallback to keyless trivia API below
      }
    }

    // 2. Bina kisi API key ke free Open Trivia API se live questions layein
    try {
      const catId = matchCategory(data.topic);
      const url = new URL("https://opentdb.com/api.php");
      url.searchParams.set("amount", "8");
      url.searchParams.set("type", "multiple");
      url.searchParams.set("difficulty", data.difficulty);
      if (catId) url.searchParams.set("category", String(catId));

      const triviaRes = await fetch(url.toString());
      if (triviaRes.ok) {
        const triviaData = await triviaRes.json();
        if (Array.isArray(triviaData.results) && triviaData.results.length > 0) {
          return triviaData.results.map(
            (r: { question: string; correct_answer: string; incorrect_answers: string[]; category: string }) => {
              const correct = decodeHtml(r.correct_answer);
              const options = shuffle([correct, ...r.incorrect_answers.map(decodeHtml)]);
              return {
                q: decodeHtml(r.question),
                options,
                answer: options.indexOf(correct),
                explain: `Category: ${decodeHtml(r.category)}. The correct answer is "${correct}".`,
              };
            }
          );
        }
      }
    } catch {
      // Offline fallback below
    }

    // 3. Built-in question bank se smart mix fallback
    const allQuestions = SUBJECTS.flatMap((s) => s.questions);
    return shuffle(allQuestions).slice(0, 8);
  });
