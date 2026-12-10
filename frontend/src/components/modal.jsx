import { useEffect, useState } from "react";
import { XIcon } from "@phosphor-icons/react";
import { useApp } from "../contexts/appContext";

const SIZE_CLASSES = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-2xl",
  xl: "max-w-4xl",
};

function ModalCard() {
  const { modal, closeModal } = useApp();
  const [isConfirming, setIsConfirming] = useState(false);

  const {
    isOpen,
    title,
    description,
    variant = "default",
    confirmText = "Confirm",
    cancelText = "Cancel",
    size = "md",
    content,
    onConfirm,
    onCancel,
  } = modal || {};

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onCancel?.();
        closeModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onCancel, closeModal]);

  if (!isOpen) return null;

  const handleClose = () => {
    if (isConfirming) return;
    onCancel?.();
    closeModal();
  };

  const handleConfirm = async () => {
    if (!onConfirm) {
      closeModal();
      return;
    }
    setIsConfirming(true);
    try {
      await onConfirm();
      closeModal();
    } finally {
      setIsConfirming(false);
    }
  };

  const confirmBtnClass =
    variant === "danger"
      ? "btn-primary bg-red-600! hover:bg-red-700!"
      : "btn-primary";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? "modal-title" : undefined}
      onClick={handleClose}
      className="fixed inset-0 z-50 flex items-end justify-center overflow-y-auto bg-slate-950/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`surface-modal flex max-h-[90dvh] w-full flex-col gap-4 overflow-hidden rounded-b-none p-4 sm:rounded-2xl sm:p-6 ${
          SIZE_CLASSES[size] || SIZE_CLASSES.md
        }`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-gray-200 pb-4">
          <div className="flex flex-col gap-2">
            {title && <h3 id="modal-title">{title}</h3>}
            {description && (
              <p className="text-sm text-gray-500">{description}</p>
            )}
          </div>

          <button
            type="button"
            aria-label="Close modal"
            onClick={handleClose}
            className="btn-text"
          >
            <XIcon size={18} />
          </button>
        </div>

        {/* Body */}
        {content && <div className="min-h-0 overflow-y-auto overscroll-contain">{content}</div>}

        {/* Footer (shown automatically when onConfirm is provided) */}
        {onConfirm && (
          <div className="flex items-center justify-end gap-2 border-t border-gray-200 pt-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={isConfirming}
              className="btn-secondary"
            >
              <span>{cancelText}</span>
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={isConfirming}
              className={`${confirmBtnClass} disabled:cursor-not-allowed disabled:opacity-50`}
            >
              <span>{isConfirming ? "Please wait..." : confirmText}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default ModalCard;
