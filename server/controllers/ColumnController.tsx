import { Request, Response } from "express";
import ColumnModel from "../models/Column";
import BoardModel from "../models/Board";
import TaskModel from "../models/Task";
import { Types } from "mongoose";
import {
  CreateColumnRequestBody,
  MoveColumnRequestBody,
} from "../types/Type";

export const createColumn = async (
  req: Request<{}, {}, CreateColumnRequestBody>,
  res: Response,
): Promise<void> => {
  try {
    const { title, boardId, order } = req.body;

    if (!title || !boardId || order === undefined) {
      res.status(400).json({
        success: false,
        message: "title, boardId и order обязательны",
      });
      return;
    }

    const board = await BoardModel.findById(boardId);
    if (!board) {
      res.status(404).json({ success: false, message: "Доска не найдена" });
      return;
    }

    const column = new ColumnModel({
      title,
      boardId: new Types.ObjectId(boardId),
      taskIds: [],
      order,
    });

    const savedColumn = await column.save();

    board.columnIds.push(savedColumn._id as Types.ObjectId);
    await board.save();

    res.status(201).json({ success: true, data: savedColumn });
  } catch (err) {
    console.error("Error creating column:", err);
    res.status(500).json({
      success: false,
      message: "Не удалось создать колонку",
    });
  }
};

export const getColumnsByBoard = async (
  req: Request<{ boardId: string }>,
  res: Response,
): Promise<void> => {
  try {
    const { boardId } = req.params;

    const columns = await ColumnModel.find({ boardId }).sort({ order: 1 });

    res.json({ success: true, data: columns });
  } catch (err) {
    console.error("Error fetching columns:", err);
    res.status(500).json({
      success: false,
      message: "Не удалось получить колонки",
    });
  }
};

export const updateColumn = async (
  req: Request<{ columnId: string }, {}, MoveColumnRequestBody & { title?: string }>,
  res: Response,
): Promise<void> => {
  try {
    const { columnId } = req.params;
    const { title, order } = req.body;

    const column = await ColumnModel.findById(columnId);
    if (!column) {
      res.status(404).json({ success: false, message: "Колонка не найдена" });
      return;
    }

    if (title !== undefined) column.title = title;
    if (order !== undefined) column.order = order;

    const updated = await column.save();

    res.json({ success: true, data: updated });
  } catch (err) {
    console.error("Error updating column:", err);
    res.status(500).json({
      success: false,
      message: "Не удалось обновить колонку",
    });
  }
};

export const deleteColumn = async (
  req: Request<{ columnId: string }>,
  res: Response,
): Promise<void> => {
  try {
    const { columnId } = req.params;

    const column = await ColumnModel.findById(columnId);
    if (!column) {
      res.status(404).json({ success: false, message: "Колонка не найдена" });
      return;
    }

    await TaskModel.deleteMany({ columnId: new Types.ObjectId(columnId) });

    await BoardModel.findByIdAndUpdate(column.boardId, {
      $pull: { columnIds: columnId },
    });

    await ColumnModel.findByIdAndDelete(columnId);

    res.json({ success: true, message: "Колонка удалена" });
  } catch (err) {
    console.error("Error deleting column:", err);
    res.status(500).json({
      success: false,
      message: "Не удалось удалить колонку",
    });
  }
};

export const reorderColumns = async (
  req: Request<{ boardId: string }, {}, { columnOrders: { columnId: string; order: number }[] }>,
  res: Response,
): Promise<void> => {
  try {
    const { boardId } = req.params;
    const { columnOrders } = req.body;

    if (!Array.isArray(columnOrders)) {
      res.status(400).json({
        success: false,
        message: "columnOrders должен быть массивом",
      });
      return;
    }

    for (const { columnId, order } of columnOrders) {
      await ColumnModel.findOneAndUpdate(
        { _id: columnId, boardId },
        { order },
      );
    }

    res.json({ success: true, message: "Порядок колонок обновлён" });
  } catch (err) {
    console.error("Error reordering columns:", err);
    res.status(500).json({
      success: false,
      message: "Не удалось обновить порядок колонок",
    });
  }
};
