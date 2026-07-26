import { Router } from "express";
import * as apiKeyController from "../controllers/apiKeyController";
import { protect } from "../middleware/auth";

const router = Router();

router.use(protect);

router.get("/", apiKeyController.listKeys);
router.post("/", apiKeyController.createKey);
router.delete("/:id", apiKeyController.revokeKey);

export default router;
