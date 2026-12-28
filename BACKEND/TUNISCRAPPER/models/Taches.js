const mongoose = require("mongoose");

const TaskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    appelOffre: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "AppelOffre",
      required: true,
    },
    priority: {
      type: String,
      enum: ["high", "medium", "low"],
      default: "medium",
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: { type: String, enum: ["todo", "done"], default: "todo" },
    deadline: { type: Date, required: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Task", TaskSchema);
