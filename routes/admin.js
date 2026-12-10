import express from "express";
import { isAdmin, isAuth, isSuperAdmin, blockDemo } from "../middlewares/isAuth.js";
import {
  createCourse,
  updateCourse,
  deleteCourse,
  addLectures,
  updateLecture,
  deleteLecture,
  getAllStats,
  getAllUser,
  updateRole,
} from "../controllers/admin.js";
import { uploadToken } from "../controllers/upload.js";

const router = express.Router();
const canWrite = [isAuth, isAdmin, blockDemo];

router.get("/stats", isAuth, isAdmin, getAllStats);
router.get("/users", isAuth, isAdmin, getAllUser);
router.put("/users/:id/role", isAuth, isSuperAdmin, blockDemo, updateRole);

router.post("/upload", ...canWrite, uploadToken);

router.post("/course/new", ...canWrite, createCourse);
router.put("/course/:id", ...canWrite, updateCourse);
router.delete("/course/:id", ...canWrite, deleteCourse);
router.post("/course/:id", ...canWrite, addLectures);
router.put("/lecture/:id", ...canWrite, updateLecture);
router.delete("/lecture/:id", ...canWrite, deleteLecture);

export default router;
