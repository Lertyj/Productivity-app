import { Request, Response } from "express";
import TaskModel from "../models/Task";
import ColumnModel from "../models/Column";
import { Types } from "mongoose";
import {
  CreateTaskRequestBody,
  MoveTaskRequestBody,
  UpdateTaskRequestBody,
} from "../types/Type";

export const createTask = async (
  req: Request<{}, {}, CreateTaskRequestBody>,
  res: Response,
): Promise<void> => {
  try {
    const { title, description, deadline, tags, columnId, boardId, order } =
      req.body;

    if (!title || !columnId || !boardId || order === undefined) {
      res.status(400).json({
        success: false,
        message: "title, columnId, boardId и order обязательны",
      });
      return;
    }

    const column = await ColumnModel.findById(columnId);
    if (!column) {
      res.status(404).json({
        success: false,
        message: "Колонка не найдена",
      });
      return;
    }

    const task = new TaskModel({
      title,
      description,
      deadline,
      tags: tags || [],
      columnId: new Types.ObjectId(columnId),
      boardId: new Types.ObjectId(boardId),
      order,
    });

    const savedTask = await task.save();

    column.taskIds.push(savedTask._id as Types.ObjectId);
    await column.save();

    res.status(201).json({ success: true, data: savedTask });
  } catch (err) {
    console.error("Error creating task:", err);
    res.status(500).json({
      success: false,
      message: "Не удалось создать задачу",
    });
  }
};

export const getTasksByColumn = async (
  req: Request<{ columnId: string }>,
  res: Response,
): Promise<void> => {
  try {
    const { columnId } = req.params;

    const tasks = await TaskModel.find({ columnId }).sort({ order: 1 });

    res.json({ success: true, data: tasks });
  } catch (err) {
    console.error("Error fetching tasks:", err);
    res.status(500).json({
      success: false,
      message: "Не удалось получить задачи",
    });
  }
};

export const updateTask = async (
  req: Request<{ taskId: string }, {}, UpdateTaskRequestBody>,
  res: Response,
): Promise<void> => {
  try {
    const { taskId } = req.params;
    const { title, description, deadline, tags, columnId, order } = req.body;

    const task = await TaskModel.findById(taskId);
    if (!task) {
      res.status(404).json({ success: false, message: "Задача не найдена" });
      return;
    }

    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (deadline !== undefined) task.deadline = deadline ?? undefined;
    if (tags !== undefined) task.tags = tags;
    if (columnId !== undefined) {
      const newColumnId = new Types.ObjectId(columnId);
      const oldColumnId = task.columnId;

      if (!oldColumnId.equals(newColumnId)) {
        const oldColumn = await ColumnModel.findById(oldColumnId);
        if (oldColumn) {
          oldColumn.taskIds = oldColumn.taskIds.filter(
            (id) => !id.equals(taskId)
          );
          await oldColumn.save();
        }

        const newColumn = await ColumnModel.findById(newColumnId);
        if (!newColumn) {
          res.status(404).json({
            success: false,
            message: "Целевая колонка не найдена",
          });
          return;
        }
        newColumn.taskIds.push(new Types.ObjectId(taskId));
        await newColumn.save();

        task.boardId = newColumn.boardId;
      }
      task.columnId = newColumnId;
    }
    if (order !== undefined) task.order = order;

    const updated = await task.save();

    res.json({ success: true, data: updated });
  } catch (err) {
    console.error("Error updating task:", err);
    res.status(500).json({
      success: false,
      message: "Не удалось обновить задачу",
    });
  }
};

export const deleteTask = async (
  req: Request<{ taskId: string }>,
  res: Response,
): Promise<void> => {
  try {
    const { taskId } = req.params;

    const task = await TaskModel.findById(taskId);
    if (!task) {
      res.status(404).json({ success: false, message: "Задача не найдена" });
      return;
    }

    await ColumnModel.findByIdAndUpdate(task.columnId, {
      $pull: { taskIds: taskId },
    });

    await TaskModel.findByIdAndDelete(taskId);

    res.json({ success: true, message: "Задача удалена" });
  } catch (err) {
    console.error("Error deleting task:", err);
    res.status(500).json({
      success: false,
      message: "Не удалось удалить задачу",
    });
  }
};

export const moveTask = async (
  req: Request<{ taskId: string }, {}, MoveTaskRequestBody>,
  res: Response,
): Promise<void> => {
  try {
    const { taskId } = req.params;
    const { columnId, order } = req.body;

    const task = await TaskModel.findById(taskId);
    if (!task) {
      res.status(404).json({ success: false, message: "Задача не найдена" });
      return;
    }

    const oldColumnId = task.columnId;

    const sameColumnMove = columnId && columnId === oldColumnId.toString();

    if (columnId && columnId !== oldColumnId.toString()) {
      const oldColumn = await ColumnModel.findById(oldColumnId);
      if (oldColumn) {
        oldColumn.taskIds = oldColumn.taskIds.filter(
          (id) => !id.equals(taskId)
        );
        await oldColumn.save();
      }

      const newColumn = await ColumnModel.findById(columnId);
      if (!newColumn) {
        res.status(404).json({
          success: false,
          message: "Целевая колонка не найдена",
        });
        return;
      }
      newColumn.taskIds.push(new Types.ObjectId(taskId));
      await newColumn.save();

      task.boardId = newColumn.boardId;
    }

    task.columnId = columnId ? new Types.ObjectId(columnId) : task.columnId;

    if (order !== undefined) {
      if (sameColumnMove) {
        // Reorder tasks within the same column: shift other tasks' orders
        const allTasks = (await TaskModel.find({
          columnId: task.columnId,
        }).sort({ order: 1 })) as any[];

        // Remove the current task from the list
        const otherTasks = allTasks.filter(
          (t) => t._id.toString() !== taskId
        );

        // Calculate new orders: tasks before the target position keep their order,
        // tasks at or after the target position get incremented
        let currentOrder = 0;
        for (const t of otherTasks) {
          if (currentOrder === order) {
            currentOrder++;
          }
          await TaskModel.findByIdAndUpdate(t._id, { order: currentOrder });
          currentOrder++;
        }
      }
      task.order = order;
    }

    await task.save();

    res.json({ success: true, data: task });
  } catch (err) {
    console.error("Error moving task:", err);
    res.status(500).json({
      success: false,
      message: "Не удалось переместить задачу",
    });
  }
};
