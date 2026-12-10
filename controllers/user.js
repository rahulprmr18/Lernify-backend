import crypto from "crypto";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { User } from "../models/User.js";
import { sendOtpMail, sendForgotMail } from "../middlewares/sendMail.js";
import TryCatch from "../middlewares/TryCatch.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEMO_EMAILS = {
  student: "demo.student@learnify.dev",
  admin: "demo.admin@learnify.dev",
};

const signSession = (user, expiresIn = "15d") =>
  jwt.sign({ _id: user._id }, process.env.Jwt_Sec, { expiresIn });

const newOtp = () => crypto.randomInt(100000, 1000000); // always 6 digits

const issueActivation = async (pending) => {
  const otp = newOtp();
  const activationToken = jwt.sign({ user: pending, otp }, process.env.Activation_Secret, {
    expiresIn: "5m",
  });
  await sendOtpMail(pending.email, { name: pending.name, otp });
  return activationToken;
};

export const register = TryCatch(async (req, res) => {
  const name = req.body.name?.trim();
  const email = req.body.email?.trim().toLowerCase();
  const { password } = req.body;

  if (!name || !email || !password)
    return res.status(400).json({ message: "Name, email and password are required" });
  if (!EMAIL_RE.test(email)) return res.status(400).json({ message: "Enter a valid email" });
  if (password.length < 8)
    return res.status(400).json({ message: "Password must be at least 8 characters" });

  if (await User.exists({ email }))
    return res.status(400).json({ message: "An account with this email already exists" });

  const pending = { name, email, password: await bcrypt.hash(password, 10) };
  const activationToken = await issueActivation(pending);

  res.json({ message: "We sent a 6-digit code to your email", activationToken });
});

export const resendOtp = TryCatch(async (req, res) => {
  const { activationToken } = req.body;
  // The old code may have expired; we only need the pending sign-up details from it
  const { user: pending } = jwt.verify(activationToken, process.env.Activation_Secret, {
    ignoreExpiration: true,
  });
  if (await User.exists({ email: pending.email }))
    return res.status(400).json({ message: "This account is already verified, please log in" });

  const newToken = await issueActivation(pending);
  res.json({ message: "A new code is on its way", activationToken: newToken });
});

export const verifyUser = TryCatch(async (req, res) => {
  const { otp, activationToken } = req.body;

  let payload;
  try {
    payload = jwt.verify(activationToken, process.env.Activation_Secret);
  } catch {
    return res.status(400).json({ message: "This code has expired, request a new one" });
  }

  if (Number(payload.otp) !== Number(otp))
    return res.status(400).json({ message: "That code is incorrect" });

  if (await User.exists({ email: payload.user.email }))
    return res.status(400).json({ message: "This account is already verified, please log in" });

  const user = await User.create(payload.user);
  res.json({ message: "Email verified, welcome to Learnify!", token: signSession(user), user });
});

export const loginUser = TryCatch(async (req, res) => {
  const email = req.body.email?.trim().toLowerCase();
  const { password } = req.body;

  const user = await User.findOne({ email });
  const ok = user && !user.isDemo && (await bcrypt.compare(password || "", user.password));
  if (!ok) return res.status(400).json({ message: "Incorrect email or password" });

  res.json({ message: `Welcome back, ${user.name.split(" ")[0]}!`, token: signSession(user), user });
});

// One-click access for portfolio visitors
export const demoLogin = TryCatch(async (req, res) => {
  const email = DEMO_EMAILS[req.body.role];
  if (!email) return res.status(400).json({ message: "Unknown demo account" });

  const user = await User.findOne({ email, isDemo: true });
  if (!user) return res.status(503).json({ message: "Demo accounts are not set up yet" });

  res.json({
    message: `Signed in as ${user.name}`,
    token: signSession(user, "1d"),
    user,
  });
});

export const myProfile = TryCatch(async (req, res) => {
  res.json({ user: req.user });
});

export const updateProfile = TryCatch(async (req, res) => {
  const name = req.body.name?.trim();
  if (!name || name.length < 2) return res.status(400).json({ message: "Enter your full name" });

  req.user.name = name;
  await req.user.save();
  res.json({ message: "Profile updated", user: req.user });
});

export const changePassword = TryCatch(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!newPassword || newPassword.length < 8)
    return res.status(400).json({ message: "New password must be at least 8 characters" });

  const matches = await bcrypt.compare(currentPassword || "", req.user.password);
  if (!matches) return res.status(400).json({ message: "Current password is incorrect" });

  req.user.password = await bcrypt.hash(newPassword, 10);
  await req.user.save();
  res.json({ message: "Password changed" });
});

export const forgotPassword = TryCatch(async (req, res) => {
  const email = req.body.email?.trim().toLowerCase();
  const user = await User.findOne({ email });

  // Same answer either way, so the form can't be used to discover accounts
  const message = "If an account exists for this email, a reset link is on its way";
  if (!user || user.isDemo) return res.json({ message });

  const token = jwt.sign({ email }, process.env.Forgot_Secrate, { expiresIn: "15m" });
  user.resetPasswordExpire = Date.now() + 15 * 60 * 1000;
  await user.save();
  await sendForgotMail({ email, token });

  res.json({ message });
});

export const resetPassword = TryCatch(async (req, res) => {
  const { password } = req.body;
  if (!password || password.length < 8)
    return res.status(400).json({ message: "Password must be at least 8 characters" });

  let decoded;
  try {
    decoded = jwt.verify(req.query.token, process.env.Forgot_Secrate);
  } catch {
    return res.status(400).json({ message: "This reset link has expired" });
  }

  const user = await User.findOne({ email: decoded.email });
  if (!user || !user.resetPasswordExpire || user.resetPasswordExpire < Date.now())
    return res.status(400).json({ message: "This reset link has expired" });

  user.password = await bcrypt.hash(password, 10);
  user.resetPasswordExpire = undefined; // one-time use
  await user.save();

  res.json({ message: "Password updated, you can log in now" });
});
