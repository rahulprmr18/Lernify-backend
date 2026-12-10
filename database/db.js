import mongoose from "mongoose";

// Reuse one connection across requests (needed for serverless hosts like Vercel)
let connecting = null;

export const connectDb = async () => {
  if (mongoose.connection.readyState === 1) return;

  if (!connecting) {
    connecting = mongoose
      .connect(process.env.DB, { serverSelectionTimeoutMS: 10000 })
      .then(() => console.log("Connected to MongoDB"))
      .catch((error) => {
        connecting = null; // allow a retry on the next request
        throw error;
      });
  }

  await connecting;
};
