import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

type Toast = { msg: string; type: 'success' | 'error' | 'info' };

let externalShow: ((t: Toast) => void) | null = null;

export function toast(t: Toast) {
  externalShow?.(t);
}

export function ToastHost() {
  const [items, setItems] = useState<(Toast & { id: number })[]>([]);
  const [idc, setIdc] = useState(1);

  useEffect(() => {
    externalShow = (t) => {
      const id = idc;
      setIdc((c) => c + 1);
      setItems((arr) => [...arr, { ...t, id }]);
      setTimeout(() => setItems((arr) => arr.filter((x) => x.id !== id)), 3400);
    };
    return () => {
      externalShow = null;
    };
  }, [idc]);

  return (
    <div
      className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5"
      role="region"
      aria-label="Notifications"
      aria-live="polite"
      aria-atomic="false"
    >
      {items.map((t) => (
        <div
          key={t.id}
          className="animate-scale-in flex items-start gap-2.5 rounded-xl border border-navy-700 bg-navy-900/95 px-4 py-3 shadow-card backdrop-blur-md max-w-sm"
          role={t.type === 'error' ? 'alert' : 'status'}
          aria-label={t.type === 'error' ? `Error: ${t.msg}` : t.type === 'info' ? `Information: ${t.msg}` : `Success: ${t.msg}`}
        >
          {t.type === 'success' && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" aria-hidden="true" />}
          {t.type === 'error' && <AlertTriangle className="h-5 w-5 shrink-0 text-rose-400" aria-hidden="true" />}
          {t.type === 'info' && <Info className="h-5 w-5 shrink-0 text-sky-400" aria-hidden="true" />}
          <p className="text-sm text-slate-200 flex-1">{t.msg}</p>
          <button
            onClick={() => setItems((arr) => arr.filter((x) => x.id !== t.id))}
            className="text-slate-500 hover:text-slate-300"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}
