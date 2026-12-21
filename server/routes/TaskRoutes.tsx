import { Router } from "express";
import * as TaskController from "../controllers/TaskController";
import checkAuth from "../utils/checkAuth";
import {
  createTaskValidation,
  updateTaskValidation,
} from "../validations/TaskValidation";

const router = Router();

router.post(
  "/",
  checkAuth,
  createTaskValidation,
  TaskController.createTask,
);
router.get("/column/:columnId", checkAuth, TaskController.getTasksByColumn);
router.patch(
  "/:taskId",
  checkAuth,
  updateTaskValidation,
  TaskController.updateTask,
);
router.delete("/:taskId", checkAuth, TaskController.deleteTask);
router.patch("/:taskId/move", checkAuth, TaskController.moveTask);

export default router;
