import { Router } from "express";
import * as PomodoroController from "../controllers/PomodoroController";
import checkAuth from "../utils/checkAuth";
import {
  createPomodoroSessionValidation,
  getPomodoroStatsValidation,
} from "../validations/PomodoroValidation";

const router = Router();

router.post(
  "/sessions",
  checkAuth,
  createPomodoroSessionValidation,
  PomodoroController.createPomodoroSession
);

router.get(
  "/stats",
  checkAuth,
  getPomodoroStatsValidation,
  PomodoroController.getPomodoroStats
);

export default router;
