import mongoose from "mongoose";

// One document per (user, course) enrollment. createdAt doubles as the enrollment date.
const schema = new mongoose.Schema(
  {
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Courses", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    completedLectures: [{ type: mongoose.Schema.Types.ObjectId, ref: "Lecture" }],
    lastLecture: { type: mongoose.Schema.Types.ObjectId, ref: "Lecture" },
    // Set when every lecture is completed; powers the shareable certificate
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

schema.index({ user: 1, course: 1 }, { unique: true });

export const Progress = mongoose.model("Progress", schema);
