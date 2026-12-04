import { AlertTriangle, CheckCircle2, Info, X, type LucideIcon } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { cx } from './cx';
import { IconButton } from './IconButton';

export type ToastTone = 'info' | 'success' | 'error';

export interface ToastInput {
  message: string;
  tone?: ToastTone;
}
interface ToastItem extends ToastInput {
  id: number;
  tone: ToastTone;
}

/** Info and success disappear after this long. Errors stay until dismissed. */
export const TOAST_DURATION_MS = 6000;

const TONE: Record<ToastTone, { Icon: LucideIcon; text: string }> = {
  info: { Icon: Info, text: 'text-info' },
  success: { Icon: CheckCircle2, text: 'text-success' },
  error: { Icon: AlertTriangle, text: 'text-danger' },
};

function ToastView({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: number) => void }) {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (toast.tone === 'error' || paused) return;
    const timer = setTimeout(() => {
      onDismiss(toast.id);
    }, TOAST_DURATION_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [toast.id, toast.tone, paused, onDismiss]);
  const { Icon, text } = TONE[toast.tone];
  return (
    <li
      onMouseEnter={() => {
        setPaused(true);
      }}
      onMouseLeave={() => {
        setPaused(false);
      }}
      onFocus={() => {
        setPaused(true);
      }}
      onBlur={() => {
        setPaused(false);
      }}
      role={toast.tone === 'error' ? 'alert' : undefined}
      className="dw-enter dw-enter-side flex items-start gap-3 rounded-panel border border-border bg-panel-raised p-3 pl-4 text-fg shadow-overlay"
    >
      <Icon aria-hidden="true" size={18} className={cx('mt-0.5 shrink-0', text)} />
      <p className="flex-1 text-body">{toast.message}</p>
      <IconButton
        label="Dismiss"
        size="sm"
        icon={<X size={14} />}
        onClick={() => {
          onDismiss(toast.id);
        }}
      />
    </li>
  );
}

interface ToastApi {
  show: (toast: ToastInput) => void;
}
const ToastContext = createContext<ToastApi | null>(null);

/**
 * Hosts the toast list. The region is a polite live region (`role="status"`); error toasts are
 * also `role="alert"`, never time out, and need to be dismissed. Timers pause on hover and focus.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<readonly ToastItem[]>([]);
  const next = useRef(1);
  const dismiss = useCallback((id: number) => {
    setItems((list) => list.filter((t) => t.id !== id));
  }, []);
  const api = useMemo<ToastApi>(
    () => ({
      show: (toast) => {
        const id = next.current;
        next.current += 1;
        setItems((list) => [...list, { ...toast, id, tone: toast.tone ?? 'info' }]);
      },
    }),
    [],
  );
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        role="status"
        aria-label="Notifications"
        className="pointer-events-none fixed bottom-4 right-4 z-40 w-full max-w-sm print:hidden"
      >
        <ul className="pointer-events-auto flex flex-col gap-2">
          {items.map((toast) => (
            <ToastView key={toast.id} toast={toast} onDismiss={dismiss} />
          ))}
        </ul>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const api = useContext(ToastContext);
  if (!api) throw new Error('useToast needs a ToastProvider');
  return api;
}
