import React from "react";
import style from "./Task.module.css";

export interface ConfirmDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  title,
  message,
  confirmLabel = "Да",
  cancelLabel = "Нет",
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  return (
    <div className={style.modalOverlay} onClick={onCancel}>
      <div className={style.modal} onClick={(e) => e.stopPropagation()}>
        <h3 className={style.modalTitle}>{title}</h3>
        <p className={style.modalMessage}>{message}</p>
        <div className={style.modalActions}>
          <button
            className={style.btnCancel}
            data-testid="confirm-cancel-btn"
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            className={style.btnConfirm}
            data-testid="confirm-confirm-btn"
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
