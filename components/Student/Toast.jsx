// components/Student/Toast.jsx
//
// Small pop-up notifications (bottom-right) used by the student pages instead of
// the browser's alert() boxes.
//
//   import Toaster, { toast } from "../../components/Student/Toast";
//   <Toaster />                       // once on the page
//   toast.success("Feedback submitted");
//   toast.error("Could not load the survey");
//   toast.info("Feedback already submitted");

import { useEffect, useState } from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import "./Toast.css";

const EVENT = "student-toast";
let nextId = 1;

const send = (type, message, duration = 4000) => {
  if (!message) return;
  window.dispatchEvent(
    new CustomEvent(EVENT, { detail: { id: nextId++, type, message, duration } })
  );
};

export const toast = {
  success: (message, duration) => send("success", message, duration),
  error: (message, duration) => send("error", message, duration ?? 6000),
  info: (message, duration) => send("info", message, duration),
};

const ICONS = { success: CheckCircle2, error: AlertCircle, info: Info };

export default function Toaster() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    const timers = new Map();

    const remove = (id) => {
      setItems((list) => list.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
      setTimeout(() => setItems((list) => list.filter((t) => t.id !== id)), 250);
    };

    const onToast = (e) => {
      const item = e.detail;
      setItems((list) => [...list.slice(-3), item]); // at most 4 on screen
      timers.set(item.id, setTimeout(() => remove(item.id), item.duration));
    };

    window.addEventListener(EVENT, onToast);
    Toaster.remove = remove;
    return () => {
      window.removeEventListener(EVENT, onToast);
      timers.forEach((t) => clearTimeout(t));
    };
  }, []);

  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {items.map(({ id, type, message, leaving }) => {
        const Icon = ICONS[type] || Info;
        return (
          <div key={id} className={`toast toast-${type} ${leaving ? "toast-leaving" : ""}`}>
            <Icon size={18} className="toast-icon" />
            <p>{message}</p>
            <button
              type="button"
              className="toast-close"
              aria-label="Close"
              onClick={() => Toaster.remove && Toaster.remove(id)}
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}