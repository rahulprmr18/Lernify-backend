import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    // Absolute URL: an uploaded file (Vercel Blob) or a YouTube link
    video: { type: String, required: true },
    // Length in minutes (optional)
    duration: { type: Number, min: 0 },
    // Free preview lectures can be watched before enrolling
    isPreview: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    course: { type: mongoose.Schema.Types.ObjectId, ref: "Courses", required: true },
  },
  { timestamps: true }
);

export const Lecture = mongoose.model("Lecture", schema);
