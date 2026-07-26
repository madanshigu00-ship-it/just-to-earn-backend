import { Router } from "express";
import * as authController from "../controllers/authController";
import { protect } from "../middleware/auth";
import { authLimiter } from "../middleware/rateLimiter";
import { registerValidation, validate } from "../middleware/validation";
const router = Router();

// REGISTER
router.post(
  "/register",
  authLimiter,
  registerValidation,
  validate,
  authController.register
);

// LOGIN
router.post(
  "/login",
  authLimiter,
  authController.login
);


// LOGOUT
router.post(
  "/logout",
  protect,
  authController.logout
);


// GET CURRENT USER
router.get(
  "/me",
  protect,
  authController.getMe
);


// VERIFY REGISTRATION OTP
router.post(
  "/verify-registration-otp",
  authController.verifyRegistrationOtp
);


// FORGOT PASSWORD - SEND OTP
router.post(
  "/forgot-password",
  authLimiter,
  authController.forgotPassword
);


// RESET PASSWORD - OTP + NEW PASSWORD
router.post(
  "/reset-password",
  authLimiter,
  authController.resetPassword
);


export default router;