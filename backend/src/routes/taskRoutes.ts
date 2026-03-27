import { Router } from "express";
import { z } from "zod";
import { env } from "../config/env";
import {
  createTask,
  deleteTaskById,
  listPendingTasks,
  listTasks,
  TaskRecord
} from "../db/taskRepository";
import { HttpError } from "../middleware/httpError";
import { generateDailyBriefing } from "../services/aiSummaryService";

const router = Router();

const createTaskSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120, "Title is too long"),
  description: z
    .string()
    .trim()
    .max(500, "Description cannot exceed 500 characters")
    .optional(),
  dueDate: z
    .preprocess((value) => (value === "" ? undefined : value), z.string().datetime().optional())
    .optional(),
  priority: z.enum(["low", "medium", "high"]).default("medium")
});

const idParamSchema = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, "Invalid task id")
});

const serializeTask = (task: TaskRecord) => ({
  ...task,
  dueDate: task.dueDate ? task.dueDate.toISOString() : null,
  createdAt: task.createdAt.toISOString()
});

router.post("/", async (req, res, next) => {
  try {
    const payload = createTaskSchema.parse(req.body);

    const task = await createTask({
      title: payload.title,
      description: payload.description,
      dueDate: payload.dueDate ? new Date(payload.dueDate) : undefined,
      priority: payload.priority
    });

    res.status(201).json({ task: serializeTask(task) });
  } catch (error) {
    next(error);
  }
});

router.get("/", async (_req, res, next) => {
  try {
    const tasks = await listTasks();

    res.json({
      tasks: tasks.map(serializeTask)
    });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const { id } = idParamSchema.parse(req.params);

    const deleted = await deleteTaskById(id);

    if (!deleted) {
      throw new HttpError(404, "TASK_NOT_FOUND", "Task not found");
    }

    res.status(204).send();
  } catch (error) {
    next(error);
  }
});

router.get("/summary", async (_req, res, next) => {
  try {
    const tasks = await listPendingTasks();

    if (tasks.length === 0) {
      res.json({
        summary: "You have no pending tasks right now. Great job staying on top of your work.",
        provider: "none",
        model: "none",
        generatedAt: new Date().toISOString()
      });
      return;
    }

    const summary = await generateDailyBriefing(tasks);

    res.json({
      summary,
      provider: env.LLM_PROVIDER,
      model: env.LLM_MODEL,
      generatedAt: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
});

const chunkText = (text: string, size: number): string[] => {
  const chunks: string[] = [];
  for (let index = 0; index < text.length; index += size) {
    chunks.push(text.slice(index, index + size));
  }
  return chunks;
};

const sleep = (durationMs: number) => new Promise((resolve) => setTimeout(resolve, durationMs));

router.get("/summary/stream", async (_req, res, next) => {
  try {
    const tasks = await listPendingTasks();

    const text =
      tasks.length === 0
        ? "You have no pending tasks right now. Great job staying on top of your work."
        : await generateDailyBriefing(tasks);

    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache");

    const chunks = chunkText(text, 32);
    for (const chunk of chunks) {
      if (res.writableEnded) {
        break;
      }

      res.write(chunk);
      await sleep(30);
    }

    res.end();
  } catch (error) {
    next(error);
  }
});

export default router;
