import { useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useLocation } from "react-router-dom";
import { XIcon } from "@phosphor-icons/react";
import { useAppContext } from "../../context/AppContext";

function AppModal() {
  const { modalOpen, closeModal, currentChild, modalTitle, modalTriggerRef } = useAppContext();
  const location = useLocation();
  const dialogRef = useRef(null);
  const previousFocusRef = useRef(null);
  const previousLocationRef = useRef(location);

  function dismissModal() {
    const returnFocus = modalTriggerRef.current || previousFocusRef.current;
    closeModal();
    requestAnimationFrame(() => {
      if (
        returnFocus?.isConnected &&
        !document.querySelector('[role="dialog"][aria-modal="true"]')
      ) {
        returnFocus.focus({ preventScroll: true });
      }
    });
  }

  useEffect(() => {
    const previousLocation = previousLocationRef.current;
    if (
      previousLocation.pathname !== location.pathname ||
      previousLocation.search !== location.search ||
      previousLocation.hash !== location.hash
    ) {
      closeModal();
    }
    previousLocationRef.current = location;
  }, [location.pathname, location.search, location.hash, closeModal]);

  useLayoutEffect(() => {
    if (!modalOpen) return;

    previousFocusRef.current =
      modalTriggerRef.current ||
      (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const dialog = dialogRef.current;
    const focusableSelector =
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    const focusable = dialog?.querySelectorAll(focusableSelector);
    (focusable?.[0] || dialog)?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault();
        dismissModal();
        return;
      }

      if (event.key !== "Tab" || !dialog) return;
      const elements = [...dialog.querySelectorAll(focusableSelector)].filter(
        (element) => element.getClientRects().length > 0
      );
      if (elements.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
      previousFocusRef.current = null;
    };
  }, [modalOpen, closeModal]);

  if (!modalOpen) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={modalTitle ? "app-modal-title" : undefined}
      aria-label={modalTitle ? undefined : "Dialog"}
      className="fixed inset-0 z-[100] flex items-center justify-center overscroll-contain bg-slate-950/55 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) dismissModal();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="modal-scrollbar-hidden max-h-[90vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white p-5 shadow-2xl outline-none sm:p-6"
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          {modalTitle && (
            <h2 id="app-modal-title" className="m-0 text-xl font-semibold text-slate-900">
              {modalTitle}
            </h2>
          )}
          <button
            type="button"
            onClick={dismissModal}
            className="ml-auto inline-flex rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-500"
            aria-label="Close dialog"
          >
            <XIcon size={22} />
          </button>
        </div>
        {currentChild}
      </div>
    </div>,
    document.body
  );
}

export default AppModal;