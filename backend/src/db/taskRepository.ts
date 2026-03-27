import { TaskModel } from "../models/taskModel";

export type TaskRecord = {
  id: string;
  title: string;
  description: string | null;
  dueDate: Date | null;
  priority: "low" | "medium" | "high";
  completed: boolean;
  createdAt: Date;
};

const priorityOrder: Record<TaskRecord["priority"], number> = {
  high: 0,
  medium: 1,
  low: 2
};

const sortTasks = (tasks: TaskRecord[]): TaskRecord[] => {
  return [...tasks].sort((a, b) => {
    if (a.completed !== b.completed) {
      return Number(a.completed) - Number(b.completed);
    }

    const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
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

    return b.createdAt.getTime() - a.createdAt.getTime();
  });
};

const toTaskRecord = (doc: {
  _id: { toString: () => string };
  title: string;
  description?: string | null;
  dueDate?: Date | null;
  priority: "low" | "medium" | "high";
  completed: boolean;
  createdAt: Date;
}): TaskRecord => ({
  id: doc._id.toString(),
  title: doc.title,
  description: doc.description ?? null,
  dueDate: doc.dueDate ?? null,
  priority: doc.priority,
  completed: doc.completed,
  createdAt: doc.createdAt
});

export const createTask = async (input: {
  title: string;
  description?: string;
  dueDate?: Date;
  priority: "low" | "medium" | "high";
}): Promise<TaskRecord> => {
  const task = await TaskModel.create({
    title: input.title,
    description: input.description,
    dueDate: input.dueDate,
    priority: input.priority,
    completed: false
  });

  return toTaskRecord(task.toObject());
};

export const listTasks = async (): Promise<TaskRecord[]> => {
  const docs = await TaskModel.find().lean();
  return sortTasks(docs.map(toTaskRecord));
};

export const listPendingTasks = async (): Promise<TaskRecord[]> => {
  const docs = await TaskModel.find({ completed: false }).lean();
  return sortTasks(docs.map(toTaskRecord));
};

export const deleteTaskById = async (id: string): Promise<boolean> => {
  const result = await TaskModel.findByIdAndDelete(id).lean();
  return Boolean(result);
};
