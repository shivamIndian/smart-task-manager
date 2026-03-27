import { env } from "../config/env";
import { HttpError } from "../middleware/httpError";

type TaskForSummary = {
  title: string;
  description: string | null;
  dueDate: Date | null;
  priority: string;
  createdAt: Date;
};

const priorityOrder: Record<string, number> = {
  high: 0,
  medium: 1,
  low: 2
};

const formatDate = (date: Date | null): string => {
  if (!date) {
    return "no due date";
  }

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric"
  }).format(date);
};

const buildPrompt = (tasks: TaskForSummary[]) => {
  const now = new Date();

  const sortedTasks = [...tasks].sort((a, b) => {
    const priorityDiff = (priorityOrder[a.priority] ?? 3) - (priorityOrder[b.priority] ?? 3);
    if (priorityDiff !== 0) {
      return priorityDiff;
    }

    if (a.dueDate && b.dueDate) {
      return a.dueDate.getTime() - b.dueDate.getTime();
    }

    if (a.dueDate) {
      return -1;
    }

    if (b.dueDate) {
      return 1;
    }

    return a.createdAt.getTime() - b.createdAt.getTime();
  });

  const list = sortedTasks
    .map((task, index) => {
      const summary = task.description ? ` - ${task.description}` : "";
      return `${index + 1}. [${task.priority.toUpperCase()}] ${task.title} (due: ${formatDate(task.dueDate)})${summary}`;
    })
    .join("\n");

  return [
    "You are an expert productivity assistant.",
    `Today is ${now.toDateString()}.`,
    "Create a daily briefing from these pending tasks.",
    "Return plain English only (no markdown).",
    "Tone: concise, practical, and motivating.",
    "Output format:",
    "1) Priority focus for today (2-4 lines)",
    "2) Deadlines and risks (2-4 lines)",
    "3) Suggested execution plan (numbered 3-5 steps)",
    "",
    "Pending tasks:",
    list
  ].join("\n");
};

const withTimeout = (timeoutMs: number) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  return {
    signal: controller.signal,
    clear: () => clearTimeout(timeoutId)
  };
};

const callGemini = async (prompt: string): Promise<string> => {
  if (!env.GEMINI_API_KEY) {
    throw new HttpError(
      500,
      "AI_CONFIG_ERROR",
      "Missing GEMINI_API_KEY in environment variables."
    );
  }

  const timeout = withTimeout(env.AI_TIMEOUT_MS);

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${env.LLM_MODEL}:generateContent?key=${env.GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }]
            }
          ],
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 600
          }
        }),
        signal: timeout.signal
      }
    );

    const raw = (await response.json()) as {
      error?: { message?: string };
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    if (!response.ok) {
      const statusCode = response.status === 429 ? 429 : 503;
      const message = raw.error?.message ?? "Gemini API request failed.";
      throw new HttpError(statusCode, "AI_PROVIDER_ERROR", message);
    }

    const text = raw.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim();

    if (!text) {
      throw new HttpError(503, "AI_EMPTY_RESPONSE", "LLM returned an empty summary.");
    }

    return text;
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }

    if (error instanceof Error && error.name === "AbortError") {
      throw new HttpError(504, "AI_TIMEOUT", "LLM request timed out.");
    }

    throw new HttpError(503, "AI_UNAVAILABLE", "Unable to reach LLM provider.");
  } finally {
    timeout.clear();
  }
};

const callOpenAI = async (prompt: string): Promise<string> => {
  if (!env.OPENAI_API_KEY) {
    throw new HttpError(
      500,
      "AI_CONFIG_ERROR",
      "Missing OPENAI_API_KEY in environment variables."
    );
  }

  const timeout = withTimeout(env.AI_TIMEOUT_MS);

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.OPENAI_API_KEY}`
      },
      body: JSON.stringify({
        model: env.LLM_MODEL,
        input: prompt,
        temperature: 0.4,
        max_output_tokens: 600
      }),
      signal: timeout.signal
    });

    const raw = (await response.json()) as {
      error?: { message?: string };
      output_text?: string;
      output?: Array<{
        content?: Array<{
          type?: string;
          text?: string;
        }>;
      }>;
    };

    if (!response.ok) {
      const statusCode = response.status === 429 ? 429 : 503;
      const message = raw.error?.message ?? "OpenAI API request failed.";
      throw new HttpError(statusCode, "AI_PROVIDER_ERROR", message);
    }

    const fallbackText = raw.output
      ?.flatMap((item) => item.content ?? [])
      .filter((content) => content.type === "output_text" || content.type === "text")
      .map((content) => content.text ?? "")
      .join("")
      .trim();

    const text = raw.output_text?.trim() || fallbackText;

    if (!text) {
      throw new HttpError(503, "AI_EMPTY_RESPONSE", "LLM returned an empty summary.");
    }

    return text;
  } catch (error) {
    if (error instanceof HttpError) {
      throw error;
    }

    if (error instanceof Error && error.name === "AbortError") {
      throw new HttpError(504, "AI_TIMEOUT", "LLM request timed out.");
    }

    throw new HttpError(503, "AI_UNAVAILABLE", "Unable to reach LLM provider.");
  } finally {
    timeout.clear();
  }
};

export const generateDailyBriefing = async (tasks: TaskForSummary[]): Promise<string> => {
  const prompt = buildPrompt(tasks);

  if (env.LLM_PROVIDER === "openai") {
    return callOpenAI(prompt);
  }

  return callGemini(prompt);
};
