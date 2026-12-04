import { useCallback, useRef, useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';

export interface Toast {
  id: number;
  text: string;
  kind: 'success' | 'error';
}

export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);

  const push = useCallback((text: string, kind: 'success' | 'error' = 'success') => {
    const id = nextId.current++;
    setToasts((prev) => [...prev, { id, text, kind }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return { toasts, push, dismiss };
}

export function ToastStack({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: number) => void }) {
  return (
    <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm">
      {toasts.map((t) => (
        <button
          key={t.id}
          onClick={() => onDismiss(t.id)}
          className={`flex items-start gap-3 rounded-xl border-2 px-4 py-3 text-left shadow-xl transition-all animate-[toastIn_0.25s_ease-out] ${
            t.kind === 'success'
              ? 'bg-green-600 border-green-800 text-white'
              : 'bg-red-600 border-red-800 text-white'
          }`}
        >
          {t.kind === 'success' ? <CheckCircle2 size={22} className="shrink-0 mt-0.5" /> : <XCircle size={22} className="shrink-0 mt-0.5" />}
          <span className="text-sm font-bold flex-1">{t.text}</span>
        </button>
      ))}
    </div>
  );
}
