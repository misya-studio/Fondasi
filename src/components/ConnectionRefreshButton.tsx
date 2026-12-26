import { useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';

interface ConnectionRefreshButtonProps {
  variant?: 'icon' | 'sidebar';
}

export function ConnectionRefreshButton({
  variant = 'icon',
}: ConnectionRefreshButtonProps) {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);

    const onlineNow = typeof navigator !== 'undefined' ? navigator.onLine : true;
    setIsOnline(onlineNow);

    if (!onlineNow) {
      window.setTimeout(() => setRefreshing(false), 650);
      return;
    }

    try {
      if ('serviceWorker' in navigator) {
        const reg = await Promise.race([
          navigator.serviceWorker.getRegistration(),
          new Promise<undefined>((resolve) => window.setTimeout(() => resolve(undefined), 800)),
        ]);
        if (reg) {
          await Promise.race([
            reg.update(),
            new Promise<void>((resolve) => window.setTimeout(resolve, 900)),
          ]);
        }
      }
    } catch {
      // Proceed to reload even if SW update check fails
    }

    window.location.reload();
  };

  if (variant === 'sidebar') {
    return (
      <button
        type="button"
        onClick={handleRefresh}
        disabled={refreshing}
        title={isOnline ? 'Terhubung — klik untuk muat ulang' : 'Offline — klik untuk cek koneksi'}
        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs font-bold transition-colors cursor-pointer disabled:opacity-70 ${
          isOnline
            ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-200 text-emerald-800'
            : 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-800'
        }`}
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          <span
            aria-hidden="true"
            className={`w-2 h-2 rounded-full shrink-0 ${
              isOnline ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
          />
          <span className="truncate">{isOnline ? 'Terhubung' : 'Offline'}</span>
        </span>
        <span className="inline-flex items-center gap-1 shrink-0 opacity-85">
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
          <span>{refreshing ? 'Memuat' : 'Refresh'}</span>
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleRefresh}
      disabled={refreshing}
      aria-label={
        isOnline
          ? 'Terhubung — ketuk untuk refresh aplikasi'
          : 'Tidak ada koneksi — ketuk untuk cek ulang'
      }
      title={isOnline ? 'Terhubung — ketuk untuk refresh' : 'Offline — ketuk untuk cek koneksi'}
      className={`relative w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer shrink-0 transition-colors disabled:opacity-70 ${
        isOnline
          ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-700'
          : 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-700'
      }`}
    >
      {refreshing ? (
        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
      ) : isOnline ? (
        <RefreshCw className="w-3.5 h-3.5" />
      ) : (
        <WifiOff className="w-3.5 h-3.5" />
      )}
      <span
        aria-hidden="true"
        className={`w-2 h-2 rounded-full border border-white absolute -top-0.5 -right-0.5 ${
          isOnline ? 'bg-emerald-500' : 'bg-amber-500'
        }`}
      />
    </button>
  );
}
