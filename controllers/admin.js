import mongoose from "mongoose";
import { del } from "@vercel/blob";
import TryCatch from "../middlewares/TryCatch.js";
import { Courses } from "../models/Courses.js";
import { Lecture } from "../models/Lecture.js";
import { User } from "../models/User.js";
import { Progress } from "../models/Progress.js";

const LEVELS = ["Beginner", "Intermediate", "Advanced"];

// Remove uploaded files from Vercel Blob (YouTube links and other URLs are skipped)
const deleteFiles = async (urls) => {
  const blobs = urls.filter((u) => typeof u === "string" && u.includes(".blob.vercel-storage.com"));
  if (blobs.length && process.env.BLOB_READ_WRITE_TOKEN) {
    await del(blobs).catch((e) => console.error("Blob delete failed:", e.message));
  }
};

const courseFields = (body) => {
  const fields = {};
  for (const key of ["title", "description", "category", "createdBy", "image"]) {
    if (typeof body[key] === "string") fields[key] = body[key].trim();
  }
  if (body.price !== undefined) fields.price = Math.max(0, Number(body.price) || 0);
  if (body.duration !== undefined) fields.duration = Math.max(0, Number(body.duration) || 0);
  if (LEVELS.includes(body.level)) fields.level = body.level;
  if (Array.isArray(body.whatYouLearn))
    fields.whatYouLearn = body.whatYouLearn.map((s) => String(s).trim()).filter(Boolean).slice(0, 12);
  return fields;
};

export const createCourse = TryCatch(async (req, res) => {
  const fields = courseFields(req.body);
  const missing = ["title", "description", "category", "createdBy", "image"].filter((k) => !fields[k]);
  if (missing.length) return res.status(400).json({ message: `Missing: ${missing.join(", ")}` });

  const course = await Courses.create({ price: 0, duration: 0, ...fields });
  res.status(201).json({ message: "Course created", course });
});

export const updateCourse = TryCatch(async (req, res) => {
  const course = await Courses.findById(req.params.id);
  if (!course) return res.status(404).json({ message: "Course not found" });

  const fields = courseFields(req.body);
  const oldImage = course.image;
  Object.assign(course, fields);
  await course.save();
  if (fields.image && fields.image !== oldImage) await deleteFiles([oldImage]);

  res.json({ message: "Course updated", course });
});

export const deleteCourse = TryCatch(async (req, res) => {
  const course = await Courses.findById(req.params.id);
  if (!course) return res.status(404).json({ message: "Course not found" });

  const lectures = await Lecture.find({ course: course._id });
  await deleteFiles([course.image, ...lectures.map((l) => l.video)]);

  await Promise.all([
    Lecture.deleteMany({ course: course._id }),
    Progress.deleteMany({ course: course._id }),
    User.updateMany({}, { $pull: { subscription: course._id } }),
    course.deleteOne(),
  ]);

  res.json({ message: "Course deleted" });
});

export const addLectures = TryCatch(async (req, res) => {
  const course = await Courses.findById(req.params.id);
  if (!course) return res.status(404).json({ message: "Course not found" });

  const { title, description, video, duration, isPreview } = req.body;
  if (!title?.trim() || !description?.trim() || !video?.trim())
    return res.status(400).json({ message: "Title, description and video are required" });

  const order = await Lecture.countDocuments({ course: course._id });
  const lecture = await Lecture.create({
    title: title.trim(),
    description: description.trim(),
    video: video.trim(),
    duration: Number(duration) || undefined,
    isPreview: Boolean(isPreview),
    order,
    course: course._id,
  });

  res.status(201).json({ message: "Lecture added", lecture });
});

export const updateLecture = TryCatch(async (req, res) => {
  const lecture = await Lecture.findById(req.params.id);
  if (!lecture) return res.status(404).json({ message: "Lecture not found" });

  const { title, description, video, duration, isPreview } = req.body;
  const oldVideo = lecture.video;
  if (title?.trim()) lecture.title = title.trim();
  if (description?.trim()) lecture.description = description.trim();
  if (video?.trim()) lecture.video = video.trim();
  if (duration !== undefined) lecture.duration = Number(duration) || undefined;
  if (isPreview !== undefined) lecture.isPreview = Boolean(isPreview);
  await lecture.save();
  if (video && video !== oldVideo) await deleteFiles([oldVideo]);

  res.json({ message: "Lecture updated", lecture });
});

export const deleteLecture = TryCatch(async (req, res) => {
  const lecture = await Lecture.findById(req.params.id);
  if (!lecture) return res.status(404).json({ message: "Lecture not found" });

  await deleteFiles([lecture.video]);
  await Promise.all([
    Progress.updateMany({ course: lecture.course }, { $pull: { completedLectures: lecture._id } }),
    lecture.deleteOne(),
  ]);

  res.json({ message: "Lecture deleted" });
});

const lastMonths = (n) => {
  const now = new Date();
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (n - 1 - i), 1));
    return { key: `${d.getUTCFullYear()}-${d.getUTCMonth() + 1}`, start: d };
  });
};

const monthlyCounts = async (Model, since, filter = {}) => {
  const rows = await Model.aggregate([
    { $match: { createdAt: { $gte: since }, ...filter } },
    { $group: { _id: { y: { $year: "$createdAt" }, m: { $month: "$createdAt" } }, count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((r) => [`${r._id.y}-${r._id.m}`, r.count]));
};

export const getAllStats = TryCatch(async (req, res) => {
  const months = lastMonths(6);
  const since = months[0].start;

  const [totalCourses, totalLectures, totalUsers, totalEnrollments, completions, signups, enrollments, top, categories] =
    await Promise.all([
      Courses.countDocuments(),
      Lecture.countDocuments(),
      User.countDocuments({ isDemo: { $ne: true } }),
      Progress.countDocuments(),
      Progress.countDocuments({ completedAt: { $ne: null } }),
      monthlyCounts(User, since, { isDemo: { $ne: true } }),
      monthlyCounts(Progress, since),
      Progress.aggregate([
        { $group: { _id: "$course", students: { $sum: 1 } } },
        { $sort: { students: -1 } },
        { $limit: 5 },
        { $lookup: { from: "courses", localField: "_id", foreignField: "_id", as: "course" } },
        { $unwind: "$course" },
        { $project: { _id: 0, id: "$_id", title: "$course.title", students: 1 } },
      ]),
      Courses.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
    ]);

  res.json({
    stats: {
      totalCourses,
      totalCoures: totalCourses, // legacy key
      totalLectures,
      totalUsers,
      totalEnrollments,
      completionRate: totalEnrollments ? Math.round((completions * 100) / totalEnrollments) : 0,
      monthly: months.map(({ key, start }) => ({
        month: start.toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
        signups: signups[key] || 0,
        enrollments: enrollments[key] || 0,
      })),
      topCourses: top,
      categories: categories.map((c) => ({ category: c._id, count: c.count })),
    },
  });
});

const maskEmail = (email) => {
  const [name, domain] = email.split("@");
  return `${name.slice(0, 2)}${"*".repeat(Math.max(1, name.length - 2))}@${domain}`;
};

export const getAllUser = TryCatch(async (req, res) => {
  const users = await User.find({ _id: { $ne: req.user._id }, isDemo: { $ne: true } })
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    users: users.map(({ password, resetPasswordExpire, subscription, ...u }) => ({
      ...u,
      // Demo visitors must not see real people's email addresses
      email: req.user.isDemo ? maskEmail(u.email) : u.email,
      enrolled: subscription?.length || 0,
    })),
  });
});

export const updateRole = TryCatch(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id))
    return res.status(404).json({ message: "User not found" });

  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: "User not found" });
  if (user.mainrole === "superadmin" || user._id.equals(req.user._id))
    return res.status(400).json({ message: "This user's role can't be changed" });

  user.role = user.role === "admin" ? "user" : "admin";
  await user.save();

  res.json({ message: `${user.name} is now ${user.role === "admin" ? "an admin" : "a student"}` });
});
