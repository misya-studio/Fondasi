import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  CheckCircle2,
  Crown,
  Download,
  ExternalLink,
  Languages,
  Loader2,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Trash2,
  Users,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { AppLinks, AppSettings, DeviceSlot, SubscriptionPlan, SubscriptionStatus, UserProfile } from '../types/math';
import { isValidShortcutUrl, MAX_SHORTCUT_URL_LENGTH } from '../hooks/useEnglishShortcut';
import { DEFAULT_MAX_DEVICES, getMaxChildren, getSubscriptionBadge } from '../utils/access';
import { formatDeviceTimestamp } from '../utils/device';
import { LogoOptionsGallery } from './LogoOptionsGallery';

type StatusFilter = 'all' | 'active' | 'lifetime' | 'free' | 'revoked';

interface AdminPanelProps {
  onLinksUpdated?: (links: Pick<AppLinks, 'englishUrl' | 'englishEnabled'>) => void;
}

export function AdminPanel({ onLinksUpdated }: AdminPanelProps) {
  const { isAdmin } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [editingNoteUid, setEditingNoteUid] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [maxDevicesDraft, setMaxDevicesDraft] = useState(2);
  const [maxChildrenDraft, setMaxChildrenDraft] = useState(1);

  const [expandedDevicesUid, setExpandedDevicesUid] = useState<string | null>(null);
  const [userDevicesMap, setUserDevicesMap] = useState<Record<string, DeviceSlot[]>>({});
  const [loadingDevicesUid, setLoadingDevicesUid] = useState<string | null>(null);

  const [savedDefaultMaxDevices, setSavedDefaultMaxDevices] = useState<number>(DEFAULT_MAX_DEVICES);
  const [defaultMaxDevicesDraft, setDefaultMaxDevicesDraft] = useState<number>(DEFAULT_MAX_DEVICES);
  const [savingGlobalDevices, setSavingGlobalDevices] = useState(false);
  const [applyingAllDevices, setApplyingAllDevices] = useState(false);
  const [confirmApplyAllDevices, setConfirmApplyAllDevices] = useState(false);

  const [englishUrlDraft, setEnglishUrlDraft] = useState('');
  const [englishEnabledDraft, setEnglishEnabledDraft] = useState(false);
  const [savedEnglishUrl, setSavedEnglishUrl] = useState('');
  const [savedEnglishEnabled, setSavedEnglishEnabled] = useState(false);
  const [savingLinks, setSavingLinks] = useState(false);

  const loadSettings = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const snap = await getDoc(doc(db, 'settings', 'app'));
      if (snap.exists()) {
        const data = snap.data() as Partial<AppSettings>;
        const val =
          typeof data.defaultMaxDevices === 'number' && Number.isFinite(data.defaultMaxDevices)
            ? Math.max(1, Math.min(10, Math.round(data.defaultMaxDevices)))
            : DEFAULT_MAX_DEVICES;
        setSavedDefaultMaxDevices(val);
        setDefaultMaxDevicesDraft(val);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, 'settings/app');
    }

    try {
      const linksSnap = await getDoc(doc(db, 'settings', 'links'));
      if (linksSnap.exists()) {
        const linksData = linksSnap.data() as Partial<AppLinks>;
        const url = typeof linksData.englishUrl === 'string' ? linksData.englishUrl : '';
        const enabled = Boolean(linksData.englishEnabled);
        setSavedEnglishUrl(url);
        setEnglishUrlDraft(url);
        setSavedEnglishEnabled(enabled);
        setEnglishEnabledDraft(enabled);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, 'settings/links');
    }
  }, [isAdmin]);

  const loadUsers = useCallback(async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setFeedback(null);
    try {
      const q = query(collection(db, 'users'), orderBy('updatedAt', 'desc'), limit(200));
      const snap = await getDocs(q);
      setUsers(snap.docs.map((d) => d.data() as UserProfile));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'users');
      setFeedback({ type: 'err', text: 'Gagal memuat daftar akun pengguna.' });
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadUsers();
    loadSettings();
  }, [loadSettings, loadUsers]);

  const showNotice = (type: 'ok' | 'err', text: string) => {
    setFeedback({ type, text });
    window.setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const handleSetSubscription = async (
    target: UserProfile,
    status: SubscriptionStatus,
    plan: SubscriptionPlan,
    days: number | null
  ) => {
    if (target.role === 'admin' && status !== 'active') {
      showNotice('err', 'Akun admin tidak dapat dinonaktifkan dari sini.');
      return;
    }
    setBusyUid(target.uid);
    const expiresAt =
      days !== null ? Timestamp.fromDate(new Date(Date.now() + days * 24 * 60 * 60 * 1000)) : null;

    try {
      await updateDoc(doc(db, 'users', target.uid), {
        subscriptionStatus: status,
        subscriptionPlan: plan,
        subscriptionExpiresAt: expiresAt,
        updatedAt: serverTimestamp(),
      });
      setUsers((prev) =>
        prev.map((u) =>
          u.uid === target.uid
            ? {
                ...u,
                subscriptionStatus: status,
                subscriptionPlan: plan,
                subscriptionExpiresAt: expiresAt,
              }
            : u
        )
      );
      const labelMap: Record<SubscriptionPlan, string> = {
        free: 'Gratis',
        monthly: 'Aktif 30 Hari',
        yearly: 'Aktif 1 Tahun',
        lifetime: 'Seumur Hidup',
      };
      showNotice(
        'ok',
        `${target.email} diubah ke ${status === 'revoked' ? 'Dinonaktifkan' : labelMap[plan]}.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`);
      showNotice('err', 'Gagal menyimpan perubahan langganan.');
    } finally {
      setBusyUid(null);
    }
  };

  const handleSaveDetails = async (target: UserProfile) => {
    setBusyUid(target.uid);
    const safeMax = Math.max(1, Math.min(10, Math.round(maxDevicesDraft || 2)));
    const safeMaxChildren = Math.max(1, Math.min(5, Math.round(maxChildrenDraft || 1)));
    const safeNote = noteDraft.trim().slice(0, 200);
    try {
      await updateDoc(doc(db, 'users', target.uid), {
        adminNote: safeNote,
        maxDevices: safeMax,
        maxChildren: safeMaxChildren,
        updatedAt: serverTimestamp(),
      });
      setUsers((prev) =>
        prev.map((u) =>
          u.uid === target.uid
            ? { ...u, adminNote: safeNote, maxDevices: safeMax, maxChildren: safeMaxChildren }
            : u
        )
      );
      setEditingNoteUid(null);
      showNotice(
        'ok',
        `Disimpan: maks perangkat ${safeMax}, slot anak ${safeMaxChildren}.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`);
      showNotice('err', 'Gagal menyimpan catatan & limit admin.');
    } finally {
      setBusyUid(null);
    }
  };

  const handleSaveGlobalMaxDevices = async () => {
    const safeVal = Math.max(1, Math.min(10, Math.round(defaultMaxDevicesDraft || DEFAULT_MAX_DEVICES)));
    setSavingGlobalDevices(true);
    try {
      await setDoc(
        doc(db, 'settings', 'app'),
        {
          defaultMaxDevices: safeVal,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      setSavedDefaultMaxDevices(safeVal);
      setDefaultMaxDevicesDraft(safeVal);
      showNotice(
        'ok',
        `Batas perangkat bawaan akun baru disimpan: maksimal ${safeVal} perangkat.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/app');
      showNotice('err', 'Gagal menyimpan pengaturan batas perangkat.');
    } finally {
      setSavingGlobalDevices(false);
    }
  };

  const handleSaveEnglishShortcut = async () => {
    const cleanedUrl = englishUrlDraft.trim();
    if (!isValidShortcutUrl(cleanedUrl)) {
      showNotice('err', 'URL harus diawali https:// tanpa spasi (maks. 300 karakter).');
      return;
    }
    const nextEnabled = englishEnabledDraft && cleanedUrl.length > 0;
    setSavingLinks(true);
    try {
      await setDoc(
        doc(db, 'settings', 'links'),
        {
          englishUrl: cleanedUrl,
          englishEnabled: nextEnabled,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      setSavedEnglishUrl(cleanedUrl);
      setEnglishUrlDraft(cleanedUrl);
      setSavedEnglishEnabled(nextEnabled);
      setEnglishEnabledDraft(nextEnabled);
      onLinksUpdated?.({ englishUrl: cleanedUrl, englishEnabled: nextEnabled });
      showNotice(
        'ok',
        nextEnabled
          ? 'Pintasan Bahasa Inggris berhasil disimpan & ditampilkan.'
          : 'Pintasan Bahasa Inggris disembunyikan.'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/links');
      showNotice('err', 'Gagal menyimpan pintasan Bahasa Inggris.');
    } finally {
      setSavingLinks(false);
    }
  };

  const handleApplyMaxDevicesToAllUsers = async () => {
    const safeVal = Math.max(1, Math.min(10, Math.round(defaultMaxDevicesDraft || DEFAULT_MAX_DEVICES)));
    if (users.length === 0) return;
    setApplyingAllDevices(true);
    setConfirmApplyAllDevices(false);
    try {
      await setDoc(
        doc(db, 'settings', 'app'),
        {
          defaultMaxDevices: safeVal,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      setSavedDefaultMaxDevices(safeVal);
      setDefaultMaxDevicesDraft(safeVal);

      const chunkSize = 400;
      for (let i = 0; i < users.length; i += chunkSize) {
        const batch = writeBatch(db);
        const chunk = users.slice(i, i + chunkSize);
        chunk.forEach((u) => {
          batch.update(doc(db, 'users', u.uid), {
            maxDevices: safeVal,
            updatedAt: serverTimestamp(),
          });
        });
        await batch.commit();
      }
      setUsers((prev) => prev.map((u) => ({ ...u, maxDevices: safeVal })));
      showNotice(
        'ok',
        `Batas maksimal ${safeVal} perangkat berhasil diterapkan ke ${users.length} akun.`
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, 'users');
      showNotice('err', 'Gagal menerapkan batas perangkat ke semua akun.');
    } finally {
      setApplyingAllDevices(false);
    }
  };

  const handleQuickChangeUserMaxDevices = async (target: UserProfile, nextMax: number) => {
    const safeMax = Math.max(1, Math.min(10, Math.round(nextMax || DEFAULT_MAX_DEVICES)));
    if ((target.maxDevices ?? DEFAULT_MAX_DEVICES) === safeMax) return;
    setBusyUid(target.uid);
    try {
      await updateDoc(doc(db, 'users', target.uid), {
        maxDevices: safeMax,
        updatedAt: serverTimestamp(),
      });
      setUsers((prev) =>
        prev.map((u) => (u.uid === target.uid ? { ...u, maxDevices: safeMax } : u))
      );
      showNotice('ok', `${target.email}: maksimal ${safeMax} perangkat.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${target.uid}`);
      showNotice('err', 'Gagal mengubah batas perangkat pengguna.');
    } finally {
      setBusyUid(null);
    }
  };

  const handleToggleDevices = async (uid: string) => {
    if (expandedDevicesUid === uid) {
      setExpandedDevicesUid(null);
      return;
    }
    setExpandedDevicesUid(uid);
    setLoadingDevicesUid(uid);
    try {
      const snap = await getDocs(
        query(collection(db, 'users', uid, 'devices'), where('ownerId', '==', uid), limit(20))
      );
      const list = snap.docs.map((d) => d.data() as DeviceSlot);
      setUserDevicesMap((prev) => ({ ...prev, [uid]: list }));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `users/${uid}/devices`);
      showNotice('err', 'Gagal memuat daftar perangkat pengguna.');
    } finally {
      setLoadingDevicesUid(null);
    }
  };

  const handleRemoveUserDevice = async (uid: string, deviceId: string) => {
    setLoadingDevicesUid(uid);
    try {
      await deleteDoc(doc(db, 'users', uid, 'devices', deviceId));
      setUserDevicesMap((prev) => ({
        ...prev,
        [uid]: (prev[uid] ?? []).filter((d) => d.deviceId !== deviceId),
      }));
      showNotice('ok', 'Perangkat berhasil dikeluarkan.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}/devices/${deviceId}`);
      showNotice('err', 'Gagal mengeluarkan perangkat.');
    } finally {
      setLoadingDevicesUid(null);
    }
  };

  const handleResetAllDevices = async (uid: string) => {
    const devices = userDevicesMap[uid] ?? [];
    if (devices.length === 0) return;
    setLoadingDevicesUid(uid);
    try {
      await Promise.all(devices.map((d) => deleteDoc(doc(db, 'users', uid, 'devices', d.deviceId))));
      setUserDevicesMap((prev) => ({ ...prev, [uid]: [] }));
      showNotice('ok', 'Semua slot perangkat pengguna telah direset.');
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${uid}/devices`);
      showNotice('err', 'Gagal mereset perangkat.');
    } finally {
      setLoadingDevicesUid(null);
    }
  };

  const stats = useMemo(() => {
    const total = users.length;
    const lifetime = users.filter(
      (u) => u.subscriptionStatus === 'active' && u.subscriptionPlan === 'lifetime'
    ).length;
    const active = users.filter((u) => u.subscriptionStatus === 'active').length;
    const free = users.filter((u) => u.subscriptionStatus === 'free').length;
    const revoked = users.filter((u) => u.subscriptionStatus === 'revoked').length;
    return { total, lifetime, active, free, revoked };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return users.filter((u) => {
      if (filter === 'lifetime') {
        if (!(u.subscriptionStatus === 'active' && u.subscriptionPlan === 'lifetime')) return false;
      } else if (filter !== 'all' && u.subscriptionStatus !== filter) {
        return false;
      }
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        u.displayName.toLowerCase().includes(q) ||
        (u.adminNote || '').toLowerCase().includes(q)
      );
    });
  }, [filter, searchTerm, users]);

  const handleExportCsv = () => {
    const escapeCell = (raw: string | number | null | undefined) => {
      const str = String(raw ?? '');
      // Prevent CSV formula injection in spreadsheet tools
      const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const header = [
      'Email',
      'Nama',
      'Status',
      'Paket',
      'Slot Anak',
      'Maks Perangkat',
      'Bergabung',
      'Terakhir Aktif',
      'Catatan Admin',
    ];
    const rows = filteredUsers.map((u) => [
      escapeCell(u.email),
      escapeCell(u.displayName),
      escapeCell(u.subscriptionStatus),
      escapeCell(u.subscriptionPlan),
      escapeCell(getMaxChildren(u, u.role === 'admin')),
      escapeCell(u.maxDevices ?? DEFAULT_MAX_DEVICES),
      escapeCell(u.createdAt ? formatDeviceTimestamp(u.createdAt) : ''),
      escapeCell(u.updatedAt ? formatDeviceTimestamp(u.updatedAt) : ''),
      escapeCell(u.adminNote ?? ''),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `daftar-pengguna-rintik-lab-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    showNotice('ok', `Berhasil mengunduh ${filteredUsers.length} data email ke CSV.`);
  };

  if (!isAdmin) {
    return (
      <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
        <ShieldAlert className="w-10 h-10 text-rose-500 mx-auto" />
        <h2 className="font-display font-bold text-xl text-slate-900">
          Halaman Khusus Admin
        </h2>
        <p className="text-sm text-slate-600 max-w-sm mx-auto">
          Anda tidak memiliki izin untuk membuka panel pengelolaan pengguna.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5 pb-10">
      {/* Header */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 mb-1">
              <ShieldCheck className="w-4 h-4" />
              Panel Admin Terlindungi
            </div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-slate-900">
              Kelola Pengguna &amp; Langganan
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Aktifkan akses penuh (30 hari, 1 tahun, atau seumur hidup), tambah catatan, dan kelola slot perangkat pengguna.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={loading || filteredUsers.length === 0}
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-xs font-bold text-sky-700 cursor-pointer disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              Unduh CSV
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={loadUsers}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Muat Ulang
            </button>
          </div>
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { label: 'Total Pengguna', value: stats.total, color: 'text-slate-900', bg: 'bg-slate-50 border-slate-200' },
            { label: 'Mencoba (Gratis)', value: stats.free, color: 'text-sky-700', bg: 'bg-sky-50 border-sky-200' },
            { label: 'Akses Aktif', value: stats.active, color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200' },
            { label: 'Seumur Hidup', value: stats.lifetime, color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' },
          ].map((m) => (
            <div key={m.label} className={`rounded-2xl border p-3 ${m.bg}`}>
              <div className={`font-display font-bold text-2xl tabular-nums ${m.color}`}>
                {m.value}
              </div>
              <div className="text-xs font-semibold text-slate-600">{m.label}</div>
            </div>
          ))}
        </div>

        {/* Global Device Limit Settings */}
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                <Settings className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display font-bold text-sm text-slate-900">
                  Pengaturan Batas Perangkat
                </h2>
                <p className="text-xs text-slate-600">
                  Atur berapa HP/laptop yang bisa dipakai bersamaan per akun. Bawaan saat ini:{' '}
                  <span className="font-bold text-indigo-700">{savedDefaultMaxDevices} perangkat</span>.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-indigo-200">
              {[1, 2, 3, 4, 5].map((num) => {
                const active = defaultMaxDevicesDraft === num;
                return (
                  <button
                    key={num}
                    type="button"
                    disabled={savingGlobalDevices || applyingAllDevices}
                    onClick={() => setDefaultMaxDevicesDraft(num)}
                    className={`w-9 h-8 rounded-lg text-xs font-bold tabular-nums cursor-pointer transition-colors ${
                      active
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-600 hover:bg-indigo-50'
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>

            <label className="inline-flex items-center gap-1.5 bg-white px-2.5 h-10 rounded-xl border border-indigo-200 text-xs font-semibold text-slate-600">
              <span>Lainnya:</span>
              <input
                type="number"
                min={1}
                max={10}
                value={defaultMaxDevicesDraft}
                disabled={savingGlobalDevices || applyingAllDevices}
                onChange={(e) => {
                  const n = Number(e.target.value);
                  if (Number.isFinite(n)) {
                    setDefaultMaxDevicesDraft(Math.max(1, Math.min(10, Math.round(n))));
                  }
                }}
                className="w-11 text-center font-bold text-slate-900 outline-none tabular-nums"
              />
            </label>

            <button
              type="button"
              disabled={savingGlobalDevices || applyingAllDevices}
              onClick={handleSaveGlobalMaxDevices}
              className="px-3.5 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              {savingGlobalDevices && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Simpan Bawaan
            </button>

            <button
              type="button"
              disabled={savingGlobalDevices || applyingAllDevices || users.length === 0}
              onClick={() => setConfirmApplyAllDevices((v) => !v)}
              className="px-3.5 h-10 rounded-xl bg-white hover:bg-indigo-50 border border-indigo-300 text-indigo-700 text-xs font-bold cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              {applyingAllDevices && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Terapkan ke Semua Akun
            </button>
          </div>

          {confirmApplyAllDevices && (
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-white border border-amber-300 text-xs">
              <span className="font-semibold text-amber-900">
                Ubah batas perangkat semua {users.length} akun yang sudah ada menjadi maksimal{' '}
                <strong>{defaultMaxDevicesDraft} perangkat</strong>?
              </span>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmApplyAllDevices(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleApplyMaxDevicesToAllUsers}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-amber-950 font-bold cursor-pointer"
                >
                  Ya, Terapkan
                </button>
              </div>
            </div>
          )}
        </div>

        {/* External Shortcut Settings: Rintik Lab Bahasa Inggris */}
        <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                <Languages className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h2 className="font-display font-bold text-sm text-slate-900">
                  Pintasan Rintik Lab Bahasa Inggris
                </h2>
                <p className="text-xs text-slate-600">
                  Arahkan tombol pintasan ke repositori/situs Bahasa Inggris terpisah. Status:{' '}
                  <span className="font-bold text-sky-700">
                    {savedEnglishEnabled && savedEnglishUrl ? 'Aktif' : 'Disembunyikan'}
                  </span>
                  .
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2.5">
            <input
              type="url"
              value={englishUrlDraft}
              onChange={(e) => setEnglishUrlDraft(e.target.value)}
              maxLength={MAX_SHORTCUT_URL_LENGTH}
              placeholder="https://username.github.io/rintik-lab-english/"
              className="w-full px-3.5 h-10 rounded-xl bg-white border border-sky-200 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
            />
            {englishUrlDraft.trim() && !isValidShortcutUrl(englishUrlDraft) && (
              <p className="text-xs font-semibold text-rose-600">
                Gunakan tautan lengkap yang diawali <strong>https://</strong> tanpa spasi.
              </p>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={englishEnabledDraft}
                  onChange={(e) => setEnglishEnabledDraft(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                />
                <span>Tampilkan pintasan di halaman depan &amp; menu aplikasi</span>
              </label>

              <div className="flex items-center gap-2">
                {savedEnglishUrl && isValidShortcutUrl(savedEnglishUrl) && (
                  <a
                    href={savedEnglishUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 h-9 rounded-xl bg-white hover:bg-sky-50 border border-sky-300 text-sky-700 text-xs font-bold whitespace-nowrap"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Cek Link
                  </a>
                )}
                <button
                  type="button"
                  disabled={savingLinks || !isValidShortcutUrl(englishUrlDraft)}
                  onClick={handleSaveEnglishShortcut}
                  className="px-3.5 h-9 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  {savingLinks && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Simpan Pintasan
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari email, nama, atau catatan..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border-2 border-slate-200 focus:border-indigo-500 outline-none text-sm text-slate-800"
            />
          </div>
          <div className="flex gap-1 p-1 bg-slate-100 rounded-xl overflow-x-auto">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'active', label: 'Aktif' },
                { id: 'lifetime', label: 'Lifetime' },
                { id: 'free', label: 'Gratis' },
                { id: 'revoked', label: 'Nonaktif' },
              ] as { id: StatusFilter; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                  filter === item.id ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {feedback && (
          <div
            className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
              feedback.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <ShieldAlert className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </section>

      {/* Logo Options Preview & Download */}
      <LogoOptionsGallery onNotice={showNotice} />

      {/* Users List */}
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500 flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
          Memuat data pengguna...
        </div>
      ) : filteredUsers.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
          <Users className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-600">
            Belum ada akun yang cocok dengan filter ini.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredUsers.map((target) => {
            const badge = getSubscriptionBadge(target, target.role === 'admin');
            const isBusy = busyUid === target.uid;
            const isEditing = editingNoteUid === target.uid;
            const isShowingDevices = expandedDevicesUid === target.uid;
            const targetDevices = userDevicesMap[target.uid] ?? [];
            const isLoadingDev = loadingDevicesUid === target.uid;

            const badgeClass =
              badge.tone === 'admin'
                ? 'bg-indigo-100 text-indigo-800 border-indigo-200'
                : badge.tone === 'lifetime'
                ? 'bg-amber-100 text-amber-800 border-amber-300'
                : badge.tone === 'active'
                ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                : badge.tone === 'revoked'
                ? 'bg-rose-100 text-rose-700 border-rose-200'
                : badge.tone === 'expired'
                ? 'bg-orange-100 text-orange-800 border-orange-200'
                : 'bg-slate-100 text-slate-700 border-slate-200';

            return (
              <article
                key={target.uid}
                className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-3.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2.5">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display font-bold text-base text-slate-900 truncate">
                        {target.displayName}
                      </h3>
                      <span
                        className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold whitespace-nowrap ${badgeClass}`}
                      >
                        {badge.tone === 'lifetime' && (
                          <Crown className="w-3 h-3 inline mr-1 -mt-0.5" />
                        )}
                        {badge.label}
                      </span>
                    </div>
                    <div className="text-xs font-medium text-slate-600 truncate mt-0.5">
                      {target.email}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5">
                      {target.createdAt && (
                        <span>Gabung: {formatDeviceTimestamp(target.createdAt)}</span>
                      )}
                      {target.updatedAt && (
                        <span>Aktif: {formatDeviceTimestamp(target.updatedAt)}</span>
                      )}
                      <span>Maks perangkat: {target.maxDevices ?? DEFAULT_MAX_DEVICES}</span>
                      <span>
                        Slot anak: {getMaxChildren(target, target.role === 'admin')}
                      </span>
                      {target.subscriptionExpiresAt && (
                        <span>
                          Berlaku s/d: {formatDeviceTimestamp(target.subscriptionExpiresAt)}
                        </span>
                      )}
                      {target.adminNote && (
                        <span className="text-slate-600 font-medium">
                          Catatan: {target.adminNote}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Quick Subscription Controls */}
                {(() => {
                  const isFree = target.subscriptionStatus === 'free';
                  const isMonthly =
                    target.subscriptionStatus === 'active' && target.subscriptionPlan === 'monthly';
                  const isYearly =
                    target.subscriptionStatus === 'active' && target.subscriptionPlan === 'yearly';
                  const isLifetime =
                    target.subscriptionStatus === 'active' && target.subscriptionPlan === 'lifetime';
                  const isRevoked = target.subscriptionStatus === 'revoked';
                  const inactiveCls =
                    'bg-white hover:bg-slate-50 border border-slate-200 text-slate-500';

                  return (
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        aria-pressed={isFree}
                        onClick={() => handleSetSubscription(target, 'free', 'free', null)}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                          isFree ? 'bg-sky-500 border border-sky-600 text-white shadow-sm' : inactiveCls
                        }`}
                      >
                        Gratis
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        aria-pressed={isMonthly}
                        onClick={() => handleSetSubscription(target, 'active', 'monthly', 30)}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                          isMonthly
                            ? 'bg-emerald-600 border border-emerald-700 text-white shadow-sm'
                            : inactiveCls
                        }`}
                      >
                        +30 Hari
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        aria-pressed={isYearly}
                        onClick={() => handleSetSubscription(target, 'active', 'yearly', 365)}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                          isYearly
                            ? 'bg-teal-600 border border-teal-700 text-white shadow-sm'
                            : inactiveCls
                        }`}
                      >
                        +1 Tahun
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        aria-pressed={isLifetime}
                        onClick={() => handleSetSubscription(target, 'active', 'lifetime', null)}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                          isLifetime
                            ? 'bg-amber-400 border border-amber-500 text-amber-950 shadow-sm'
                            : inactiveCls
                        }`}
                      >
                        Seumur Hidup
                      </button>
                      {target.role !== 'admin' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          aria-pressed={isRevoked}
                          onClick={() => handleSetSubscription(target, 'revoked', 'free', null)}
                          className={`px-2.5 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                            isRevoked
                              ? 'bg-rose-600 border border-rose-700 text-white shadow-sm'
                              : inactiveCls
                          }`}
                        >
                          Nonaktifkan
                        </button>
                      )}

                      <div className="flex-1" />

                  <label
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700"
                    title="Atur batas perangkat untuk akun ini"
                  >
                    <Smartphone className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    <select
                      aria-label={`Batas perangkat untuk ${target.email}`}
                      disabled={isBusy}
                      value={target.maxDevices ?? DEFAULT_MAX_DEVICES}
                      onChange={(e) =>
                        handleQuickChangeUserMaxDevices(target, Number(e.target.value))
                      }
                      className="bg-transparent text-xs font-bold text-slate-800 outline-none cursor-pointer disabled:opacity-50"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                        <option key={n} value={n}>
                          {n} device
                        </option>
                      ))}
                    </select>
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      if (isEditing) {
                        setEditingNoteUid(null);
                      } else {
                        setEditingNoteUid(target.uid);
                        setNoteDraft(target.adminNote ?? '');
                        setMaxDevicesDraft(target.maxDevices ?? DEFAULT_MAX_DEVICES);
                        setMaxChildrenDraft(getMaxChildren(target, target.role === 'admin'));
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-600 cursor-pointer"
                  >
                    {isEditing ? 'Tutup Edit' : 'Catatan / Limit'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleDevices(target.uid)}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    Perangkat
                  </button>
                    </div>
                  );
                })()}

                {/* Inline Note, Max Devices & Max Children Editor */}
                {isEditing && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid sm:grid-cols-[1fr_105px_95px_auto] gap-2.5 items-end">
                    <label className="space-y-1">
                      <span className="text-[11px] font-bold text-slate-600">Catatan Admin</span>
                      <input
                        type="text"
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        maxLength={200}
                        placeholder="Misal: Transfer BCA / WA 0812..."
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] font-bold text-slate-600">Maks Perangkat</span>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={maxDevicesDraft}
                        onChange={(e) => setMaxDevicesDraft(Number(e.target.value))}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 tabular-nums"
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-[11px] font-bold text-slate-600">Slot Anak</span>
                      <input
                        type="number"
                        min={1}
                        max={5}
                        value={maxChildrenDraft}
                        onChange={(e) => setMaxChildrenDraft(Number(e.target.value))}
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs text-slate-800 tabular-nums"
                      />
                    </label>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleSaveDetails(target)}
                      className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer disabled:opacity-50 h-[34px]"
                    >
                      Simpan
                    </button>
                  </div>
                )}

                {/* User Devices Sub-panel */}
                {isShowingDevices && (
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-700">
                        Perangkat Aktif ({targetDevices.length}/{target.maxDevices ?? DEFAULT_MAX_DEVICES})
                      </span>
                      {targetDevices.length > 0 && (
                        <button
                          type="button"
                          disabled={isLoadingDev}
                          onClick={() => handleResetAllDevices(target.uid)}
                          className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                        >
                          Reset Semua
                        </button>
                      )}
                    </div>
                    {isLoadingDev ? (
                      <div className="text-xs text-slate-500 flex items-center gap-1.5">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Memuat perangkat...
                      </div>
                    ) : targetDevices.length === 0 ? (
                      <div className="text-xs text-slate-500">
                        Tidak ada perangkat aktif saat ini.
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {targetDevices.map((dev) => (
                          <div
                            key={dev.deviceId}
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white border border-slate-200"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-slate-800 truncate">
                                {dev.label}
                              </div>
                              <div className="text-[10px] text-slate-400">
                                Aktif: {formatDeviceTimestamp(dev.lastActiveAt)}
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={isLoadingDev}
                              onClick={() => handleRemoveUserDevice(target.uid, dev.deviceId)}
                              className="text-rose-600 hover:text-rose-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Hapus
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
