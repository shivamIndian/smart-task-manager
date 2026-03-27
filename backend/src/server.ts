import app from "./app";
import { env } from "./config/env";
import { connectToDatabase, disconnectFromDatabase } from "./db/mongo";

const bootstrap = async () => {
  try {
    await connectToDatabase();

    const server = app.listen(env.PORT, () => {
      console.log(`Backend running on http://localhost:${env.PORT}`);
    });

    const gracefulShutdown = async () => {
      console.log("Shutting down server...");
      server.close();
      await disconnectFromDatabase();
      process.exit(0);
    };

    process.on("SIGINT", () => {
      void gracefulShutdown();
    });

    process.on("SIGTERM", () => {
      void gracefulShutdown();
    });
  } catch (error) {
    console.error("Failed to start server", error);
    process.exit(1);
  }
};

void bootstrap();
