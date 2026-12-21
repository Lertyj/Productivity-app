import mongoose, { Schema, Model } from "mongoose";
import { IBoard, IBoardDocument } from "../types/Type";

const BoardSchema: Schema<IBoardDocument> = new Schema(
  {
    title: { type: String, required: true },
    description: { type: String },
    owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
    columnIds: [{ type: Schema.Types.ObjectId, ref: "Column" }],
  },
  {
    timestamps: true,
  }
);

const BoardModel: Model<IBoardDocument> =
  (mongoose.models.Board as Model<IBoardDocument>) ||
  mongoose.model<IBoardDocument>("Board", BoardSchema);

export default BoardModel;
