import { Document, Types } from "mongoose";
import { UserDocument } from "../models/User";

declare global {
  namespace Express {
    interface Request {
      userId?: string;
      user?: {
        _id: string;
      };
    }
  }
}

export interface ITask {
  title: string;
  description?: string;
  deadline?: Date;
  tags?: { title: string; color: string }[];
  columnId: Types.ObjectId;
  boardId: Types.ObjectId;
  order: number;
}
export interface ITaskDocument extends ITask, Document {}

export interface IColumn {
  title: string;
  boardId: Types.ObjectId;
  taskIds: Types.ObjectId[];
  order: number;
}
export interface IColumnDocument extends IColumn, Document {}

export interface IBoard {
  title: string;
  description?: string;
  owner: Types.ObjectId;
  columnIds: Types.ObjectId[];
}
export interface IBoardDocument extends IBoard, Document {}

export interface User {
  email: string;
  name?: string;
  avatarUrl?: string;
}

export interface RegisterRequestBody {
  email: string;
  password: string;
}
export interface LoginRequestBody {
  email: string;
  password: string;
}
export interface ResetPasswordRequestBody {
  email: string;
  newPassword: string;
  reEnterPassword: string;
}

export type UserResponseData = Omit<UserDocument, "passwordHash">;

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string | string[];
  message?: string;
}
export interface JwtPayload {
  _id: string;
}
export interface CreateBoardRequestBody {
  name: string;
}
export interface CreateColumnRequestBody {
  title: string;
  boardId: string;
  order: number;
}
export interface CreateTaskRequestBody {
  title: string;
  description?: string;
  deadline?: Date;
  tags?: { title: string; color: string }[];
  columnId: string;
  boardId: string;
  order: number;
}
export interface UpdateTaskRequestBody {
  title?: string;
  description?: string;
  deadline?: Date | null;
  tags?: { title: string; color: string }[];
  columnId?: string;
  order?: number;
}
export interface MoveTaskRequestBody {
  columnId: string;
  order: number;
}
export interface MoveColumnRequestBody {
  order: number;
}

export interface PomodoroSession {
  _id?: string;
  userId: string;
  completedAt: Date;
  durationMinutes: number;
  mode: "focus";
  kind: "work" | "round";
  status?: "completed" | "aborted";
  roundId?: string;
  roundSettings?: {
    workCyclesTotal: number;
    cyclesBeforeLongBreak: number;
  };
  completedWorkIntervals?: number;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface CreatePomodoroSessionRequestBody {
  durationMinutes: number;
  completedAt: Date;
  mode: "focus";
  kind?: "work" | "round";
  status?: "completed" | "aborted";
  roundId?: string;
  roundSettings?: {
    workCyclesTotal: number;
    cyclesBeforeLongBreak: number;
  };
  completedWorkIntervals?: number;
}

export interface PomodoroChartBar {
  label: string;
  completed: number;
  incomplete: number;
  total: number;
}

export interface PomodoroStatsResponse {
  totalCycles: number;
  completedCycles: number;
  incompleteCycles: number;
  todayCycles: number;
  periodCycles: number;
  chartData: PomodoroChartBar[];
}

export interface PomodoroStatsQuery {
  period?: "day" | "week" | "month";
  tz?: string;
}

export interface PomodoroSettings {
  workMin: number;
  shortBreakMin: number;
  longBreakMin: number;
  workCyclesTotal: number;
  cyclesBeforeLongBreak: number;
}
