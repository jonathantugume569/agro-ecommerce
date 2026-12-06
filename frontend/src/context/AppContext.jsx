import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";

const AppContext = createContext(null);

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useAppContext must be used inside <AppProvider>.");
  }
  return context;
};

export const AppProvider = ({ children }) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [currentChild, setCurrentChild] = useState(null);
  const [modalTitle, setModalTitle] = useState("");
  const modalOnCloseRef = useRef(null);
  const modalTriggerRef = useRef(null);

  const openModal = useCallback((child, title = "", onClose = null, triggerElement = null) => {
    const activeElement = triggerElement || document.activeElement;
    modalTriggerRef.current =
      activeElement instanceof HTMLElement && activeElement !== document.body
        ? activeElement
        : null;
    setCurrentChild(child);
    setModalTitle(title);
    modalOnCloseRef.current = onClose;
    setModalOpen(true);
  }, []);

  const closeModal = useCallback(() => {
    setModalOpen(false);
    setCurrentChild(null);
    setModalTitle("");

    const callback = modalOnCloseRef.current;
    modalOnCloseRef.current = null;
    callback?.();
  }, []);

  const value = useMemo(
    () => ({ modalOpen, currentChild, modalTitle, openModal, closeModal, modalTriggerRef }),
    [modalOpen, currentChild, modalTitle, openModal, closeModal]
  );

  return (
    <AppContext.Provider value={value}>{children}</AppContext.Provider>
  );
};