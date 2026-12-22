import express from "express";
import protect from "../middleware/authMiddleware.js";

import {
  addReading,
  getReadings,
  getReadingById,
  updateReading,
  deleteReading,
} from "../controllers/readingController.js";

const router = express.Router();

// Protect all reading routes
router.use(protect);

router.post("/", addReading);
router.get("/", getReadings);
router.get("/:id", getReadingById);
router.put("/:id", updateReading);
router.delete("/:id", deleteReading);

export default router;