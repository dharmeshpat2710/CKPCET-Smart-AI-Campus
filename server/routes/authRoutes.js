import express from "express";
import {
  login,
  getCaptcha,
  sendLoginOtp,
  resendLoginOtp,
  verifyLoginOtp,
  forgotPasswordSendOtp,
  forgotPasswordVerifyOtp,
  forgotPasswordReset,
  getMe,
  changePassword,
} from "../controllers/authController.js";
import { verifyToken } from "../middleware/auth.js";

const router = express.Router();

router.get("/captcha", getCaptcha);
router.post("/login", login);
router.post("/send-otp", sendLoginOtp);
router.post("/resend-otp", resendLoginOtp);
router.post("/verify-otp", verifyLoginOtp);

// Forgot Password API
router.post("/forgot-password/send-otp", forgotPasswordSendOtp);
router.post("/forgot-password/verify-otp", forgotPasswordVerifyOtp);
router.post("/forgot-password/reset", forgotPasswordReset);

router.get("/me", verifyToken, getMe);
router.post("/change-password", verifyToken, changePassword);

export default router;
