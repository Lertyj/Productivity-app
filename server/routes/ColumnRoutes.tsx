import { Router } from "express";
import * as ColumnController from "../controllers/ColumnController";
import checkAuth from "../utils/checkAuth";
import {
  createColumnValidation,
  updateColumnValidation,
} from "../validations/ColumnValidation";

const router = Router();

router.post(
  "/",
  checkAuth,
  createColumnValidation,
  ColumnController.createColumn,
);
router.get("/board/:boardId", checkAuth, ColumnController.getColumnsByBoard);
router.patch(
  "/:columnId",
  checkAuth,
  updateColumnValidation,
  ColumnController.updateColumn,
);
router.delete("/:columnId", checkAuth, ColumnController.deleteColumn);
router.patch(
  "/board/:boardId/reorder",
  checkAuth,
  ColumnController.reorderColumns,
);

export default router;
