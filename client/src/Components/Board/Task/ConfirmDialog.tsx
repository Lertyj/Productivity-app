import React from "react";
import { createPortal } from "react-dom";
import style from "./Task.module.css";

export interface ConfirmDialogProps {
  isOpen?: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  "data-testid"?: string;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen = false,
  title,
  message,
  confirmLabel = "Да",
  cancelLabel = "Нет",
  onConfirm,
  onCancel,
  "data-testid": testId,
}) => {
  if (!isOpen) return null;

  return createPortal(
    <div className={style.confirmOverlay} onClick={onCancel} data-testid={testId}>
      <div className={style.confirmPanel} onClick={(e) => e.stopPropagation()}>
        <h3 className={style.confirmTitle}>{title}</h3>
        <p className={style.confirmMessage}>{message}</p>
        <div className={style.confirmActions}>
          <button
            type="button"
            className={style.confirmCancelBtn}
            data-testid="confirm-cancel-btn"
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={style.confirmConfirmBtn}
            data-testid="confirm-confirm-btn"
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
