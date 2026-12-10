import express from "express";
import {
  register,
  verifyUser,
  resendOtp,
  loginUser,
  demoLogin,
  myProfile,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
} from "../controllers/user.js";
import { addProgress, getYourProgress, getMyLearning } from "../controllers/course.js";
import { isAuth, blockDemo } from "../middlewares/isAuth.js";

const router = express.Router();

router.post("/user/register", register);
router.post("/user/verify", verifyUser);
router.post("/user/resend-otp", resendOtp);
router.post("/user/login", loginUser);
router.post("/user/demo", demoLogin);
router.post("/user/forgot", forgotPassword);
router.post("/user/reset", resetPassword);

router.get("/user/me", isAuth, myProfile);
router.put("/user/me", isAuth, blockDemo, updateProfile);
router.put("/user/password", isAuth, blockDemo, changePassword);

router.get("/user/learning", isAuth, getMyLearning);
router.get("/user/progress", isAuth, getYourProgress);
router.post("/user/progress", isAuth, addProgress);

export default router;
