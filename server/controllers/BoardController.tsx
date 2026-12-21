import { Request, Response } from "express";
import BoardModel from "../models/Board";
import ColumnModel from "../models/Column";
import TaskModel from "../models/Task";
import { Types } from "mongoose";
import { IBoard } from "../types/Type";

export const createBoard = async (
  req: Request<{}, {}, IBoard>,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user?._id;
    const { title, description } = req.body;

    if (!userId) {
      res.status(401).json({ message: "Пользователь не авторизован" });
      return;
    }

    if (!title) {
      res.status(400).json({ message: "Название доски обязательно" });
      return;
    }

    const doc = new BoardModel({
      title,
      description,
      owner: new Types.ObjectId(userId),
      columnIds: [],
    });

    const board = await doc.save();
    res.status(201).json({ success: true, data: board });
  } catch (err) {
    console.error("Error creating board:", err);
    res.status(500).json({ message: "Could not create board" });
  }
};

export const getUserBoards = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const userId = req.user?._id;

    if (!userId) {
      res.status(401).json({ error: "Пользователь не определен" });
      return;
    }

    const boards = await BoardModel.find({ owner: userId }).sort({
      createdAt: -1,
    });
    res.json({ success: true, data: boards });
  } catch (error) {
    console.error("Error fetching boards:", error);
    res.status(500).json({ error: "Ошибка при получении досок из БД" });
  }
};

export const getBoardById = async (
  req: Request<{ boardId: string }>,
  res: Response,
): Promise<void> => {
  try {
    const { boardId } = req.params;

    const board = await BoardModel.findById(boardId);
    if (!board) {
      res.status(404).json({ success: false, message: "Доска не найдена" });
      return;
    }

    const columns = await ColumnModel.find({ boardId }).sort({ order: 1 });

    const columnsWithTasks = await Promise.all(
      columns.map(async (column) => {
        const tasks = await TaskModel.find({
          columnId: column._id,
        }).sort({ order: 1 });
        return { ...column.toObject(), tasks };
      }),
    );

    res.json({
      success: true,
      data: { ...board.toObject(), columns: columnsWithTasks },
    });
  } catch (err) {
    console.error("Error fetching board:", err);
    res.status(500).json({
      success: false,
      message: "Не удалось получить доску",
    });
  }
};

export const updateBoard = async (
  req: Request<{ boardId: string }, {}, Partial<IBoard>>,
  res: Response,
): Promise<void> => {
  try {
    const { boardId } = req.params;
    const { title, description } = req.body;

    const board = await BoardModel.findById(boardId);
    if (!board) {
      res.status(404).json({ success: false, message: "Доска не найдена" });
      return;
    }

    if (title !== undefined) board.title = title;
    if (description !== undefined) board.description = description;

    const updated = await board.save();
    res.json({ success: true, data: updated });
  } catch (err) {
    console.error("Error updating board:", err);
    res.status(500).json({
      success: false,
      message: "Не удалось обновить доску",
    });
  }
};

export const deleteBoard = async (
  req: Request<{ boardId: string }>,
  res: Response,
): Promise<void> => {
  try {
    const { boardId } = req.params;

    const board = await BoardModel.findById(boardId);
    if (!board) {
      res.status(404).json({ success: false, message: "Доска не найдена" });
      return;
    }

    await ColumnModel.deleteMany({ boardId });
    await TaskModel.deleteMany({ boardId });
    await BoardModel.findByIdAndDelete(boardId);

    res.json({ success: true, message: "Доска удалена" });
  } catch (err) {
    console.error("Error deleting board:", err);
    res.status(500).json({
      success: false,
      message: "Не удалось удалить доску",
    });
  }
};
