import { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Bell, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

const ToastContext = createContext(null);

const STYLES = {
  emergency: { icon: AlertTriangle, box: 'border-coral-deep bg-[#fdecef]', tint: 'text-coral-deep' },
  success: { icon: CheckCircle2, box: 'border-mint-deep bg-[#e9f7f3]', tint: 'text-mint-deep' },
  info: { icon: Info, box: 'border-[#245c8f] bg-[#eaf3fb]', tint: 'text-[#245c8f]' },
  notification: { icon: Bell, box: 'border-coral bg-paper', tint: 'text-coral-deep' },
};

let toastId = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    if (timersRef.current.has(id)) {
      clearTimeout(timersRef.current.get(id));
      timersRef.current.delete(id);
    }
  }, []);

  const addToast = useCallback(({ title, body, type = 'notification', duration = 6000, link }) => {
    const id = ++toastId;
    setToasts((prev) => [...prev.slice(-4), { id, title, body, type, link }]);
    if (duration > 0) {
      timersRef.current.set(id, setTimeout(() => removeToast(id), duration));
    }
    return id;
  }, [removeToast]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => timers.forEach((timer) => clearTimeout(timer));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast, removeToast }}>
      {children}
      <div className="pointer-events-none fixed right-4 top-4 z-[9999] flex max-w-sm flex-col gap-3" aria-live="polite">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onClose={() => removeToast(toast.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ toast, onClose }) {
  const navigate = useNavigate();
  const { icon: Icon, box, tint } = STYLES[toast.type] || STYLES.notification;

  return (
    <div className={`animate-slide-in-right pointer-events-auto flex items-start gap-3 rounded-2xl border-l-4 p-4 shadow-[var(--shadow-pop)] ${box}`} role="alert">
      <Icon className={`mt-0.5 h-5 w-5 flex-shrink-0 ${tint}`} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">{toast.title}</p>
        {toast.body && <p className="mt-0.5 line-clamp-2 text-xs text-dim">{toast.body}</p>}
        {toast.link && (
          <button
            type="button"
            onClick={() => { navigate(toast.link); onClose(); }}
            className="mt-1.5 text-xs font-bold text-coral-deep hover:underline"
          >
            View details →
          </button>
        )}
      </div>
      <button type="button" onClick={onClose} aria-label="Dismiss" className="flex-shrink-0 p-0.5 text-faint hover:text-ink">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
}
