import Razorpay from "razorpay";

// Payments are optional: without keys, paid courses use a demo checkout (no real charge)
export const razorpay =
  process.env.Razorpay_Key && process.env.Razorpay_Secret
    ? new Razorpay({ key_id: process.env.Razorpay_Key, key_secret: process.env.Razorpay_Secret })
    : null;
