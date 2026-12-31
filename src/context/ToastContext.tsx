import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { cx } from '../lib/format';

type ToastVariant = 'success' | 'error' | 'info';

export interface ToastAction {
  label: string;
  to?: string;
  onClick?: () => void;
}

export interface ToastOptions {
  message: string;
  variant?: ToastVariant;
  action?: ToastAction;
  duration?: number;
}

interface ToastItem extends Required<Omit<ToastOptions, 'action'>> {
  id: number;
  action?: ToastAction;
}

interface ToastContextValue {
  notify: (options: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback(
    (options: ToastOptions) => {
      const id = nextId.current;
      nextId.current += 1;
      const item: ToastItem = {
        id,
        message: options.message,
        variant: options.variant ?? 'info',
        duration: options.duration ?? 4500,
        action: options.action,
      };
      setToasts((current) => [...current.slice(-2), item]);
      window.setTimeout(() => dismiss(id), item.duration);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-viewport" aria-live="polite" aria-atomic="false">
        {toasts.map((toast) => {
          const Icon =
            toast.variant === 'success'
              ? CheckCircle2
              : toast.variant === 'error'
                ? AlertCircle
                : Info;
          return (
            <div key={toast.id} className={cx('toast', `toast--${toast.variant}`)} role="status">
              <span className="toast__icon">
                <Icon size={18} strokeWidth={1.7} />
              </span>
              <p className="toast__message">{toast.message}</p>
              {toast.action ? (
                toast.action.to ? (
                  <Link
                    to={toast.action.to}
                    className="toast__action"
                    onClick={() => dismiss(toast.id)}
                  >
                    {toast.action.label}
                  </Link>
                ) : (
                  <button
                    type="button"
                    className="toast__action"
                    onClick={() => {
                      toast.action?.onClick?.();
                      dismiss(toast.id);
                    }}
                  >
                    {toast.action.label}
                  </button>
                )
              ) : null}
              <button
                type="button"
                className="toast__close"
                aria-label="Dismiss notification"
                onClick={() => dismiss(toast.id)}
              >
                <X size={15} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');
  return context;
}
