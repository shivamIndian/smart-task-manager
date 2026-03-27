import { InferSchemaType, Schema, model } from "mongoose";

const taskSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: null
    },
    dueDate: {
      type: Date,
      default: null
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium"
    },
    completed: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

export type TaskDocument = InferSchemaType<typeof taskSchema> & {
  _id: { toString: () => string };
  createdAt: Date;
  updatedAt: Date;
};

export const TaskModel = model("Task", taskSchema);
