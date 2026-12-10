import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: true },
    // "user" | "admin"
    role: { type: String, default: "user" },
    // "user" | "superadmin" (superadmins can promote other users)
    mainrole: { type: String, default: "user" },
    subscription: [{ type: mongoose.Schema.Types.ObjectId, ref: "Courses" }],
    // Shared demo accounts for portfolio visitors; admin writes are blocked for them
    isDemo: { type: Boolean, default: false },
    resetPasswordExpire: Date,
  },
  { timestamps: true }
);

// Never send password hashes to the client
schema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.password;
    delete ret.resetPasswordExpire;
    return ret;
  },
});

export const User = mongoose.model("User", schema);
