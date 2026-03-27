import { Task } from "./types";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000";

type ApiErrorShape = {
  error?: {
    message?: string;
  };
};

const readApiError = async (response: Response): Promise<string> => {
  try {
    const body = (await response.json()) as ApiErrorShape;
    return body.error?.message ?? `Request failed with ${response.status}`;
  } catch {
    return `Request failed with ${response.status}`;
  }
};

export const getTasks = async (): Promise<Task[]> => {
  const response = await fetch(`${API_BASE_URL}/tasks`);

  if (!response.ok) {
    throw new Error(await readApiError(response));
  }

  const payload = (await response.json()) as { tasks: Task[] };
  return payload.tasks;
};

export const createTask = async (input: {
  title: string;
  description?: string;
  dueDate?: string;
  priority: "low" | "medium" | "high";
}): Promise<Task> => {
  const response = await fetch(`${API_BASE_URL}/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(input)
  });

  if (!response.ok) {
    throw new Error(await readApiError(response));
  }

  const payload = (await response.json()) as { task: Task };
  return payload.task;
};

export const deleteTask = async (taskId: string): Promise<void> => {
  const response = await fetch(`${API_BASE_URL}/tasks/${taskId}`, {
    method: "DELETE"
  });

  if (!response.ok) {
    throw new Error(await readApiError(response));
  }
};

export const getBriefing = async (): Promise<string> => {
  const response = await fetch(`${API_BASE_URL}/tasks/summary`);

  if (!response.ok) {
    throw new Error(await readApiError(response));
  }

  const payload = (await response.json()) as { summary: string };
  return payload.summary;
};

export const streamBriefing = async (onChunk: (chunk: string) => void): Promise<void> => {
  const response = await fetch(`${API_BASE_URL}/tasks/summary/stream`);

  if (!response.ok) {
    throw new Error(await readApiError(response));
  }

  if (!response.body) {
    const fullText = await response.text();
    onChunk(fullText);
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();

    if (done) {
      const trailingText = decoder.decode();
      if (trailingText) {
        onChunk(trailingText);
      }
      break;
    }

    onChunk(decoder.decode(value, { stream: true }));
  }
};
