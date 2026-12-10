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
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onCancel?.();
        closeModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`surface-container flex max-h-[90vh] w-full flex-col gap-4 overflow-hidden bg-white p-4 shadow-xl ${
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
        {content && <div className="overflow-y-auto">{content}</div>}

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
