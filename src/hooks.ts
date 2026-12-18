import { useCallback, useEffect, useState } from 'react';

export function useLocalStorage<T>(key: string, fallback: () => T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : fallback();
    } catch {
      return fallback();
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // storage unavailable — state still works for the session
    }
  }, [key, value]);

  return [value, setValue] as const;
}

export type Toast = { id: number; message: string; kind: 'success' | 'info' | 'error' };

export function useToasts() {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, kind: Toast['kind'] = 'success') => {
      const id = Date.now() + Math.random();
      setToasts((t) => [...t, { id, message, kind }]);
      window.setTimeout(() => dismiss(id), 3600);
    },
    [dismiss],
  );

  return { toasts, toast, dismiss };
}

export type ToastApi = ReturnType<typeof useToasts>;
