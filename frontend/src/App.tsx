import { FormEvent, useEffect, useMemo, useState } from "react";
import { createTask, deleteTask, getBriefing, getTasks, streamBriefing } from "./api";
import { Task } from "./types";

type FormState = {
  title: string;
  description: string;
  dueDate: string;
  priority: "low" | "medium" | "high";
};

const initialForm: FormState = {
  title: "",
  description: "",
  dueDate: "",
  priority: "medium"
};

const formatDate = (value: string | null) => {
  if (!value) {
    return "No due date";
  }

  return new Date(value).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
};

const App = () => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [form, setForm] = useState<FormState>(initialForm);
  const [isLoadingTasks, setIsLoadingTasks] = useState(true);
  const [isSubmittingTask, setIsSubmittingTask] = useState(false);
  const [isGeneratingBriefing, setIsGeneratingBriefing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [briefing, setBriefing] = useState("Click \"Generate Briefing\" to get your AI plan for the day.");

  const pendingTaskCount = useMemo(() => tasks.filter((task) => !task.completed).length, [tasks]);

  const loadTasks = async () => {
    setIsLoadingTasks(true);
    setErrorMessage(null);

    try {
      const data = await getTasks();
      setTasks(data);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to load tasks.");
    } finally {
      setIsLoadingTasks(false);
    }
  };

  useEffect(() => {
    void loadTasks();
  }, []);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setIsSubmittingTask(true);
    setErrorMessage(null);

    try {
      await createTask({
        title: form.title,
        description: form.description || undefined,
        dueDate: form.dueDate ? new Date(`${form.dueDate}T09:00:00`).toISOString() : undefined,
        priority: form.priority
      });

      setForm(initialForm);
      await loadTasks();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to create task.");
    } finally {
      setIsSubmittingTask(false);
    }
  };

  const onDelete = async (taskId: string) => {
    setErrorMessage(null);

    try {
      await deleteTask(taskId);
      setTasks((currentTasks) => currentTasks.filter((task) => task.id !== taskId));
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Failed to delete task.");
    }
  };

  const onGenerateBriefing = async () => {
    setIsGeneratingBriefing(true);
    setErrorMessage(null);
    setBriefing("");

    try {
      await streamBriefing((chunk) => {
        setBriefing((current) => current + chunk);
      });

      setBriefing((current) => current || "No summary generated.");
    } catch (streamError) {
      try {
        const fallback = await getBriefing();
        setBriefing(fallback);
      } catch (fallbackError) {
        const message =
          fallbackError instanceof Error
            ? fallbackError.message
            : streamError instanceof Error
              ? streamError.message
              : "Failed to generate briefing.";
        setErrorMessage(message);
        setBriefing("Could not generate briefing right now. Please retry.");
      }
    } finally {
      setIsGeneratingBriefing(false);
    }
  };

  return (
    <main className="page">
      <section className="panel intro-panel">
        <h1>Smart Task Manager</h1>
        <p>Track your work and generate an AI briefing to plan your day with clear priorities.</p>
        <div className="stats-chip">Pending Tasks: {pendingTaskCount}</div>
      </section>

      {errorMessage && <div className="error-banner">{errorMessage}</div>}

      <section className="content-grid">
        <article className="panel">
          <h2>Add Task</h2>
          <form className="task-form" onSubmit={onSubmit}>
            <label>
              Title
              <input
                required
                maxLength={120}
                value={form.title}
                onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                placeholder="Prepare sprint summary"
              />
            </label>

            <label>
              Description
              <textarea
                maxLength={500}
                rows={3}
                value={form.description}
                onChange={(event) =>
                  setForm((current) => ({ ...current, description: event.target.value }))
                }
                placeholder="Optional context"
              />
            </label>

            <div className="row">
              <label>
                Due Date
                <input
                  type="date"
                  value={form.dueDate}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, dueDate: event.target.value }))
                  }
                />
              </label>

              <label>
                Priority
                <select
                  value={form.priority}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      priority: event.target.value as FormState["priority"]
                    }))
                  }
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </label>
            </div>

            <button type="submit" disabled={isSubmittingTask}>
              {isSubmittingTask ? "Saving..." : "Add Task"}
            </button>
          </form>
        </article>

        <article className="panel">
          <div className="tasks-header">
            <h2>Task List</h2>
            <button className="ghost-button" onClick={() => void loadTasks()} disabled={isLoadingTasks}>
              Refresh
            </button>
          </div>

          {isLoadingTasks ? (
            <p className="muted">Loading tasks...</p>
          ) : tasks.length === 0 ? (
            <p className="muted">No tasks yet. Add your first task to get started.</p>
          ) : (
            <ul className="task-list">
              {tasks.map((task) => (
                <li key={task.id} className={`task-card priority-${task.priority}`}>
                  <div>
                    <h3>{task.title}</h3>
                    {task.description && <p>{task.description}</p>}
                    <small>Due: {formatDate(task.dueDate)}</small>
                  </div>
                  <button onClick={() => void onDelete(task.id)}>Delete</button>
                </li>
              ))}
            </ul>
          )}
        </article>
      </section>

      <section className="panel briefing-panel">
        <div className="tasks-header">
          <h2>AI Daily Briefing</h2>
          <button onClick={() => void onGenerateBriefing()} disabled={isGeneratingBriefing}>
            {isGeneratingBriefing ? "Generating..." : "Generate Briefing"}
          </button>
        </div>
        <pre className="briefing-output">{briefing}</pre>
      </section>
    </main>
  );
};

export default App;
