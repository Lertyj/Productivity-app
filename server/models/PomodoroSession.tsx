import mongoose, {
  Schema,
  model,
  Model,
  Types,
} from "mongoose";

interface PomodoroSessionDoc {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  completedAt: Date;
  durationMinutes: number;
  mode: "focus";
  kind: "work" | "round";
  status?: "completed" | "aborted";
  roundId?: Types.ObjectId;
  roundSettings?: {
    workCyclesTotal: number;
    cyclesBeforeLongBreak: number;
  };
  completedWorkIntervals?: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const PomodoroSessionSchema = new Schema<PomodoroSessionDoc>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  completedAt: { type: Date, required: true },
  durationMinutes: { type: Number, required: true, min: 1 },
  mode: { type: String, required: true, enum: ["focus"] },
  kind: {
    type: String,
    required: true,
    enum: ["work", "round"],
    default: "work",
  },
  status: {
    type: String,
    enum: ["completed", "aborted"],
    default: "completed",
  },
  roundId: { type: Schema.Types.ObjectId },
  roundSettings: {
    workCyclesTotal: { type: Number },
    cyclesBeforeLongBreak: { type: Number },
  },
  completedWorkIntervals: { type: Number, default: 0 },
}, { timestamps: true });

PomodoroSessionSchema.index({ userId: 1, completedAt: -1 });
PomodoroSessionSchema.index({ userId: 1, kind: 1, completedAt: -1 });

const PomodoroSessionModel: Model<PomodoroSessionDoc> =
  (mongoose.models.PomodoroSession as Model<PomodoroSessionDoc>) ||
  mongoose.model<PomodoroSessionDoc>("PomodoroSession", PomodoroSessionSchema);

export default PomodoroSessionModel;
