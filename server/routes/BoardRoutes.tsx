import { Router } from "express";
import * as BoardController from "../controllers/BoardController";
import checkAuth from "../utils/checkAuth";
import {
  createBoardValidation,
  updateBoardValidation,
} from "../validations/BoardValidation";

const router = Router();

router.post(
  "/boards",
  checkAuth,
  createBoardValidation,
  BoardController.createBoard,
);
router.get("/boards", checkAuth, BoardController.getUserBoards);
router.get("/boards/:boardId", checkAuth, BoardController.getBoardById);
router.patch(
  "/boards/:boardId",
  checkAuth,
  updateBoardValidation,
  BoardController.updateBoard,
);
router.delete("/boards/:boardId", checkAuth, BoardController.deleteBoard);

export default router;
