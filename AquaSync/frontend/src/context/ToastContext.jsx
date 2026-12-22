import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const remove = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const add = useCallback((message, type = 'info', duration = 4200) => {
    const id = `${Date.now()}_${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    if (duration > 0) {
      setTimeout(() => remove(id), duration);
    }
  }, [remove]);

  const api = {
    success: (msg) => add(msg, 'success'),
    error: (msg) => add(msg, 'error', 5500),
    warning: (msg) => add(msg, 'warning'),
    info: (msg) => add(msg, 'info'),
  };

  const renderIcon = (type) => {
    if (type === 'success') return <CheckCircle2 size={18} color="#059669" className="flex-shrink-0 mt-1" />;
    if (type === 'error') return <AlertCircle size={18} color="#dc2626" className="flex-shrink-0 mt-1" />;
    if (type === 'warning') return <AlertTriangle size={18} color="#d97706" className="flex-shrink-0 mt-1" />;
    return <Info size={18} color="#0284c7" className="flex-shrink-0 mt-1" />;
  };

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-container-aqua" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast-item ${t.type}`}>
            {renderIcon(t.type)}
            <div className="small fw-medium text-dark flex-grow-1" style={{ lineHeight: 1.45 }}>
              {t.message}
            </div>
            <button
              type="button"
              onClick={() => remove(t.id)}
              className="btn btn-link p-0 text-muted"
              aria-label="Close notification"
            >
              <X size={15} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
};
