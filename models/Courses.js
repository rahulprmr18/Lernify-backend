import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    image: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    // Total length of the course content, in minutes
    duration: { type: Number, required: true, min: 0 },
    category: { type: String, required: true },
    level: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced"],
      default: "Beginner",
    },
    whatYouLearn: [{ type: String, trim: true }],
    createdBy: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

export const Courses = mongoose.model("Courses", schema);
