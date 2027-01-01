import { useEffect, useRef, type ReactNode } from "react";

/** Native modal keeps focus and pointer events inside, even over a sticky header. */
export default function Modal({ children, onClose, label, drawer = false, busy = false }: {
  children: ReactNode;
  onClose: () => void;
  label: string;
  drawer?: boolean;
  busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = previous;
    };
  }, []);
  return (
    <dialog ref={ref} className={drawer ? "sf-overlay" : "sf-modal-layer"} aria-label={label}
      onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}
      onMouseDown={event => { if (event.target === event.currentTarget && !busy) onClose(); }}>
      {children}
    </dialog>
  );
}
