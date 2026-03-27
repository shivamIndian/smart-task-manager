import cors from "cors";
import express from "express";
import { errorHandler, notFoundHandler } from "./middleware/errorHandlers";
import taskRoutes from "./routes/taskRoutes";

const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173"
  })
);
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/tasks", taskRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
