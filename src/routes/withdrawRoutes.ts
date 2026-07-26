import { Router } from "express";

import {
  createWithdraw,
  getMyWithdraws
} from "../controllers/withdrawController";

import { protect } from "../middleware/auth";


const router = Router();


// LOGIN REQUIRED
router.use(protect);


// CREATE WITHDRAW
router.post(
  "/",
  createWithdraw
);


// WITHDRAW HISTORY
router.get(
  "/",
  getMyWithdraws
);


export default router;