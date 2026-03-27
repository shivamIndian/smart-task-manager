import mongoose from "mongoose";
import { env } from "../config/env";

mongoose.set("strictQuery", true);

export const connectToDatabase = async () => {
  await mongoose.connect(env.MONGO_URI, {
    dbName: env.MONGO_DB_NAME
  });

  console.log("Connected to MongoDB");
};

export const disconnectFromDatabase = async () => {
  await mongoose.disconnect();
};
