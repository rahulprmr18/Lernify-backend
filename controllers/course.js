import crypto from "crypto";
import mongoose from "mongoose";
import TryCatch from "../middlewares/TryCatch.js";
import { Courses } from "../models/Courses.js";
import { Lecture } from "../models/Lecture.js";
import { User } from "../models/User.js";
import { Progress } from "../models/Progress.js";
import { Payment } from "../models/Payment.js";
import { razorpay } from "../lib/razorpay.js";

const isValidId = (id) => mongoose.isValidObjectId(id);
const isEnrolled = (user, courseId) =>
  user.subscription.some((id) => id.toString() === courseId.toString());
const canAccess = (user, courseId) => user.role === "admin" || isEnrolled(user, courseId);
const lectureSort = { order: 1, createdAt: 1 };

// lectureCount and student count for each course id
const courseStats = async (ids) => {
  const [lectures, students] = await Promise.all([
    Lecture.aggregate([
      { $match: { course: { $in: ids } } },
      { $group: { _id: "$course", count: { $sum: 1 } } },
    ]),
    User.aggregate([
      { $match: { subscription: { $in: ids } } },
      { $unwind: "$subscription" },
      { $match: { subscription: { $in: ids } } },
      { $group: { _id: "$subscription", count: { $sum: 1 } } },
    ]),
  ]);
  const toMap = (rows) => Object.fromEntries(rows.map((r) => [r._id.toString(), r.count]));
  return { lectures: toMap(lectures), students: toMap(students) };
};

const withStats = async (courses) => {
  const stats = await courseStats(courses.map((c) => c._id));
  return courses.map((c) => ({
    ...c,
    lectureCount: stats.lectures[c._id.toString()] || 0,
    students: stats.students[c._id.toString()] || 0,
  }));
};

const enroll = async (user, course) => {
  if (!isEnrolled(user, course._id)) {
    user.subscription.push(course._id);
    await user.save();
  }
  await Progress.updateOne(
    { user: user._id, course: course._id },
    { $setOnInsert: { completedLectures: [] } },
    { upsert: true }
  );
};

export const getAllCourses = TryCatch(async (req, res) => {
  const courses = await Courses.find().sort({ createdAt: -1 }).lean();
  res.json({ courses: await withStats(courses) });
});

// Public course page: details plus the curriculum. Videos are only included for free previews.
export const getSingleCourse = TryCatch(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: "Course not found" });

  const course = await Courses.findById(req.params.id).lean();
  if (!course) return res.status(404).json({ message: "Course not found" });

  const lectures = await Lecture.find({ course: course._id }).sort(lectureSort).lean();
  const [withCounts] = await withStats([course]);

  res.json({
    course: withCounts,
    curriculum: lectures.map(({ _id, title, description, duration, isPreview, video }) => ({
      _id,
      title,
      description,
      duration,
      isPreview,
      ...(isPreview ? { video } : {}),
    })),
  });
});

export const fetchLectures = TryCatch(async (req, res) => {
  if (!canAccess(req.user, req.params.id))
    return res.status(403).json({ message: "Enroll in this course to watch its lectures" });

  const lectures = await Lecture.find({ course: req.params.id }).sort(lectureSort);
  res.json({ lectures });
});

export const fetchLecture = TryCatch(async (req, res) => {
  const lecture = await Lecture.findById(req.params.id);
  if (!lecture) return res.status(404).json({ message: "Lecture not found" });

  if (!canAccess(req.user, lecture.course))
    return res.status(403).json({ message: "Enroll in this course to watch its lectures" });

  // Remember where the student left off
  if (isEnrolled(req.user, lecture.course)) {
    await Progress.updateOne(
      { user: req.user._id, course: lecture.course },
      { $set: { lastLecture: lecture._id } }
    );
  }

  res.json({ lecture });
});

export const getMyCourses = TryCatch(async (req, res) => {
  const courses = await Courses.find({ _id: { $in: req.user.subscription } }).lean();
  res.json({ courses: await withStats(courses) });
});

// Enrolled courses with progress, for the student dashboard
export const getMyLearning = TryCatch(async (req, res) => {
  const ids = req.user.subscription;
  const [courses, progress] = await Promise.all([
    Courses.find({ _id: { $in: ids } }).lean(),
    Progress.find({ user: req.user._id, course: { $in: ids } }).lean(),
  ]);
  const enriched = await withStats(courses);
  const byCourse = Object.fromEntries(progress.map((p) => [p.course.toString(), p]));

  const learning = enriched
    .map((course) => {
      const p = byCourse[course._id.toString()];
      const completed = p?.completedLectures.length || 0;
      return {
        course,
        progressId: p?._id || null,
        completed,
        total: course.lectureCount,
        percent: course.lectureCount ? Math.round((completed * 100) / course.lectureCount) : 0,
        lastLecture: p?.lastLecture || null,
        completedAt: p?.completedAt || null,
        enrolledAt: p?.createdAt || null,
        updatedAt: p?.updatedAt || null,
      };
    })
    .sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));

  res.json({ learning });
});

// Free courses enroll instantly. Paid courses use Razorpay when configured, otherwise a demo checkout.
export const checkout = TryCatch(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: "Course not found" });
  const course = await Courses.findById(req.params.id);
  if (!course) return res.status(404).json({ message: "Course not found" });

  if (isEnrolled(req.user, course._id))
    return res.status(400).json({ message: "You're already enrolled in this course" });

  if (course.price === 0 || !razorpay) {
    await enroll(req.user, course);
    return res.json({
      enrolled: true,
      demo: course.price > 0,
      message: course.price > 0 ? "Enrolled (demo checkout, no payment taken)" : "You're enrolled!",
    });
  }

  const order = await razorpay.orders.create({
    amount: Math.round(course.price * 100),
    currency: "INR",
    receipt: `c_${course._id.toString().slice(-8)}_${Date.now()}`,
  });

  res.status(201).json({ order, course, key: process.env.Razorpay_Key });
});

export const paymentVerification = TryCatch(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (!process.env.Razorpay_Secret)
    return res.status(400).json({ message: "Payments are not configured" });

  const expected = crypto
    .createHmac("sha256", process.env.Razorpay_Secret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  if (expected !== razorpay_signature) return res.status(400).json({ message: "Payment failed" });

  const course = await Courses.findById(req.params.id);
  if (!course) return res.status(404).json({ message: "Course not found" });

  await Payment.create({
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    user: req.user._id,
    course: course._id,
    amount: course.price,
  });
  await enroll(req.user, course);

  res.json({ message: "Payment successful, you're enrolled!" });
});

const progressSummary = async (progress, courseId) => {
  const total = await Lecture.countDocuments({ course: courseId });
  const completed = progress?.completedLectures.length || 0;
  return {
    progress,
    completedLectures: completed,
    allLectures: total,
    coursProgressPercentage: total ? Math.round((completed * 100) / total) : 0,
  };
};

// Mark a lecture complete (or incomplete with completed=false)
export const addProgress = TryCatch(async (req, res) => {
  const courseId = req.body.course || req.query.course;
  const lectureId = req.body.lectureId || req.query.lectureId;
  const completed = req.body.completed !== false;

  if (!isValidId(courseId) || !isValidId(lectureId))
    return res.status(400).json({ message: "Invalid course or lecture" });
  if (!isEnrolled(req.user, courseId))
    return res.status(403).json({ message: "Enroll in this course to track progress" });
  if (!(await Lecture.exists({ _id: lectureId, course: courseId })))
    return res.status(404).json({ message: "Lecture not found in this course" });

  let progress = await Progress.findOneAndUpdate(
    { user: req.user._id, course: courseId },
    completed
      ? { $addToSet: { completedLectures: lectureId } }
      : { $pull: { completedLectures: lectureId } },
    { new: true, upsert: true }
  );

  const total = await Lecture.countDocuments({ course: courseId });
  const done = total > 0 && progress.completedLectures.length >= total;
  if (done && !progress.completedAt) progress.completedAt = new Date();
  if (!done) progress.completedAt = null;
  progress = await progress.save();

  res.json({
    message: completed ? "Lecture completed" : "Marked as not completed",
    ...(await progressSummary(progress, courseId)),
  });
});

export const getYourProgress = TryCatch(async (req, res) => {
  const courseId = req.query.course;
  if (!isValidId(courseId)) return res.status(400).json({ message: "Invalid course" });

  const progress = await Progress.findOne({ user: req.user._id, course: courseId });
  res.json(await progressSummary(progress, courseId));
});

// Public, shareable certificate of completion
export const getCertificate = TryCatch(async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: "Certificate not found" });

  const progress = await Progress.findById(req.params.id)
    .populate("user", "name")
    .populate("course", "title createdBy duration category level");

  if (!progress?.completedAt || !progress.user || !progress.course)
    return res.status(404).json({ message: "Certificate not found" });

  res.json({
    certificate: {
      id: progress._id,
      name: progress.user.name,
      course: progress.course,
      completedAt: progress.completedAt,
      lectures: progress.completedLectures.length,
    },
  });
});
