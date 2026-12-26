import { useState } from 'react';
import { Check, Copy, Crown, Loader2, Lock, Pencil, Plus, Trash2, Users, X } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { TRACK_LIST } from '../data/curriculum';
import { ChildAvatarColor, ChildProfile, TrackId, UserProgress } from '../types/math';
import {
  CHILD_AVATAR_COLORS,
  getAvatarColorMeta,
  getChildInitials,
  MAX_CHILDREN_PER_ACCOUNT,
} from '../utils/children';

interface ChildProfileModalProps {
  mode: 'onboarding' | 'manage';
  guestProgressToMigrate?: UserProgress;
  onClose?: () => void;
}

type InnerView = 'list' | 'add' | 'edit' | 'upgrade';

function formatSaveError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw === 'CHILD_SLOT_LIMIT') {
    return 'Slot anak sudah penuh. Aktifkan slot tambahan melalui admin untuk menambah profil anak baru.';
  }
  const lower = raw.toLowerCase();
  if (lower.includes('permission-denied') || lower.includes('insufficient permissions')) {
    return 'Izin penyimpanan ditolak oleh server. Coba keluar lalu masuk ulang, atau hubungi admin.';
  }
  if (lower.includes('quota') || lower.includes('resource-exhausted')) {
    return 'Batas kuota penyimpanan harian tercapai. Silakan coba lagi besok.';
  }
  if (lower.includes('offline') || lower.includes('unavailable')) {
    return 'Sedang tidak terhubung ke server. Periksa koneksi internet lalu coba lagi.';
  }
  if (lower.includes('verifikasi')) {
    return raw;
  }
  return 'Gagal menyimpan profil anak. Silakan coba beberapa saat lagi.';
}

export function ChildProfileModal({
  mode,
  guestProgressToMigrate,
  onClose,
}: ChildProfileModalProps) {
  const {
    user,
    childrenProfiles,
    activeChild,
    maxChildren,
    selectChild,
    addChildProfile,
    updateChildProfile,
    deleteChildProfile,
  } = useAuth();

  const [view, setView] = useState<InnerView>(mode === 'onboarding' ? 'add' : 'list');
  const [editingChild, setEditingChild] = useState<ChildProfile | null>(null);
  const [nickname, setNickname] = useState('');
  const [avatarColor, setAvatarColor] = useState<ChildAvatarColor>(
    CHILD_AVATAR_COLORS[childrenProfiles.length % CHILD_AVATAR_COLORS.length].id
  );
  const [trackId, setTrackId] = useState<TrackId>(guestProgressToMigrate?.activeTrack ?? 'tka');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const isOnboarding = mode === 'onboarding';
  const hasFreeSlotAvailable = childrenProfiles.length < maxChildren;
  const reachedAbsoluteMax = childrenProfiles.length >= MAX_CHILDREN_PER_ACCOUNT;

  const openAddForm = () => {
    if (!hasFreeSlotAvailable) {
      setView('upgrade');
      return;
    }
    setEditingChild(null);
    setNickname('');
    setAvatarColor(CHILD_AVATAR_COLORS[childrenProfiles.length % CHILD_AVATAR_COLORS.length].id);
    setTrackId('tka');
    setErrorMsg('');
    setView('add');
  };

  const openEditForm = (child: ChildProfile) => {
    setEditingChild(child);
    setNickname(child.nickname);
    setAvatarColor(child.avatarColor);
    setTrackId(child.activeTrack);
    setErrorMsg('');
    setView('edit');
  };

  const handleCopyEmail = async () => {
    if (!user?.email) return;
    try {
      await navigator.clipboard.writeText(user.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nickname.trim();
    if (!trimmed) {
      setErrorMsg('Silakan isi nama panggilan anak.');
      return;
    }
    setErrorMsg('');
    setBusy(true);
    try {
      if (view === 'edit' && editingChild) {
        await updateChildProfile(editingChild.id, {
          nickname: trimmed,
          avatarColor,
          activeTrack: trackId,
        });
        setView('list');
      } else {
        await addChildProfile({
          nickname: trimmed,
          avatarColor,
          activeTrack: trackId,
          // Only migrate local guest progress for the very first child profile!
          initialProgress: childrenProfiles.length === 0 ? guestProgressToMigrate : undefined,
        });
        if (isOnboarding) {
          onClose?.();
        } else {
          setView('list');
        }
      }
    } catch (err) {
      if (err instanceof Error && err.message === 'CHILD_SLOT_LIMIT') {
        setView('upgrade');
        return;
      }
      setErrorMsg(formatSaveError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (childId: string) => {
    setBusy(true);
    setErrorMsg('');
    try {
      await deleteChildProfile(childId);
      setConfirmDeleteId(null);
    } catch (err) {
      setErrorMsg(formatSaveError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[65] bg-slate-900/55 flex items-center justify-center p-4">
      <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 max-w-md w-full space-y-5 animate-pop-in max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display font-bold text-xl text-slate-900">
              {isOnboarding
                ? 'Halo! Siapa Nama Panggilan Adik?'
                : view === 'upgrade'
                ? 'Tambah Slot Anak'
                : view === 'add'
                ? 'Tambah Profil Anak'
                : view === 'edit'
                ? 'Edit Profil Anak'
                : 'Pilih / Tambah Profil Anak'}
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              {isOnboarding
                ? 'Wajib diisi untuk pertama kali masuk. Nama ini dipakai untuk menyapa anak dan dicetak di rapor belajar.'
                : view === 'upgrade'
                ? 'Setiap akun sudah termasuk 1 profil anak gratis. Untuk menambah profil anak berikutnya, aktifkan slot tambahan berbayar melalui admin.'
                : view === 'add'
                ? 'Setiap anak memiliki jalur, XP, bintang, dan rapor sendiri yang terpisah.'
                : view === 'edit'
                ? 'Perbarui nama panggilan, warna avatar, atau tingkat awal.'
                : `Slot profil anak terpakai: ${childrenProfiles.length} / ${maxChildren}.`}
            </p>
          </div>
          {!isOnboarding && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* LIST VIEW */}
        {view === 'list' && (
          <div className="space-y-3">
            <div className="space-y-2">
              {childrenProfiles.map((child) => {
                const isCurrent = activeChild?.id === child.id;
                const color = getAvatarColorMeta(child.avatarColor);
                const trackLabel = TRACK_LIST.find((t) => t.id === child.activeTrack)?.label ?? 'TK A';
                const isConfirmingDel = confirmDeleteId === child.id;
                return (
                  <div
                    key={child.id}
                    className={`p-3 rounded-2xl border-2 transition-colors ${
                      isCurrent ? 'bg-sky-50 border-sky-400' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          selectChild(child.id);
                          onClose?.();
                        }}
                        className="flex-1 flex items-center gap-3 min-w-0 text-left cursor-pointer"
                      >
                        <div
                          className={`w-11 h-11 rounded-2xl border-b-4 flex items-center justify-center font-display font-bold text-base shrink-0 ${color.bg} ${color.border} ${color.text}`}
                        >
                          {getChildInitials(child.nickname)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-bold text-sm text-slate-900 truncate flex items-center gap-1.5">
                            {child.nickname}
                            {isCurrent && (
                              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-sky-700 bg-white border border-sky-200 px-1.5 py-0.5 rounded-md">
                                <Check className="w-3 h-3" />
                                Aktif
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-semibold text-slate-500 tabular-nums">
                            {trackLabel} · {child.progressData.xp} XP ·{' '}
                            {Object.keys(child.progressData.completedLessons).length} kartu
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditForm(child)}
                          aria-label={`Edit ${child.nickname}`}
                          className="p-2 rounded-xl text-slate-500 hover:text-sky-700 hover:bg-white cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        {childrenProfiles.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(isConfirmingDel ? null : child.id)}
                            aria-label={`Hapus ${child.nickname}`}
                            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {isConfirmingDel && (
                      <div className="mt-2.5 pt-2.5 border-t border-slate-200 flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-rose-700">
                          Hapus profil {child.nickname}?
                        </span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 font-bold cursor-pointer"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleDelete(child.id)}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                          >
                            Ya, Hapus
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                {errorMsg}
              </div>
            )}

            {hasFreeSlotAvailable && !reachedAbsoluteMax ? (
              <button
                type="button"
                onClick={openAddForm}
                className="w-full py-3 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-b-4 border-emerald-700 text-white font-display font-bold text-sm flex items-center justify-center gap-2 btn-tactile cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                Tambah Anak Ke-{childrenProfiles.length + 1}
              </button>
            ) : !reachedAbsoluteMax ? (
              <button
                type="button"
                onClick={() => setView('upgrade')}
                className="w-full py-3 px-4 rounded-2xl bg-amber-400 hover:bg-amber-300 border-b-4 border-amber-600 text-amber-950 font-display font-bold text-sm flex items-center justify-center gap-2 btn-tactile cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                Tambah Anak Ke-{childrenProfiles.length + 1} (Slot Berbayar)
              </button>
            ) : (
              <div className="text-center text-xs text-slate-500 flex items-center justify-center gap-1.5 py-1">
                <Users className="w-3.5 h-3.5" />
                Maksimal {MAX_CHILDREN_PER_ACCOUNT} profil anak per akun.
              </div>
            )}
          </div>
        )}

        {/* UPGRADE EXTRA CHILD SLOT VIEW */}
        {view === 'upgrade' && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-2.5 text-sm text-amber-950">
              <div className="flex items-center gap-2 font-display font-bold">
                <Crown className="w-5 h-5 text-amber-600 shrink-0" />
                Slot Tambahan Profil Anak
              </div>
              <p className="text-xs leading-relaxed text-amber-900">
                Saat ini akun Anda memiliki <strong>{maxChildren} slot anak</strong> (terpakai{' '}
                {childrenProfiles.length}). Untuk menambahkan anak ke-{childrenProfiles.length + 1}{' '}
                dengan progres, XP, streak, dan rapor terpisah, diperlukan pembelian slot tambahan.
              </p>
              <ul className="space-y-1.5 text-xs pt-1">
                {[
                  'Progres Matematika, Membaca & Iqro terpisah per anak',
                  'Rapor perkembangan & ekspor PNG masing-masing nama',
                  'Bisa ditambah hingga maksimal 5 anak per akun orang tua',
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {user?.email && (
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="text-[11px] font-bold text-slate-500">
                  Kirim email akun ini ke admin untuk menambah slot anak:
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-slate-900 truncate">{user.email}</span>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-xs font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    {copiedEmail ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Tersalin
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Salin
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setView('list')}
                className="flex-1 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-display font-bold text-sm cursor-pointer"
              >
                Kembali
              </button>
              <button
                type="button"
                onClick={() => onClose?.()}
                className="flex-1 py-2.5 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white font-display font-bold text-sm btn-tactile cursor-pointer"
              >
                Oke, Mengerti
              </button>
            </div>
          </div>
        )}

        {/* ADD / EDIT FORM */}
        {(view === 'add' || view === 'edit') && (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-bold text-slate-700">Nama Panggilan Anak</span>
              <input
                type="text"
                value={nickname}
                onChange={(e) => setNickname(e.target.value)}
                maxLength={40}
                placeholder="Contoh: Rafi, Aisyah, Budi"
                autoFocus
                required
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 focus:border-sky-500 outline-none text-sm font-semibold text-slate-800"
              />
            </label>

            <div className="space-y-1.5">
              <span className="text-xs font-bold text-slate-700 block">Tingkat Belajar</span>
              <div className="grid grid-cols-3 gap-2">
                {TRACK_LIST.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTrackId(t.id)}
                    className={`py-2 px-2 rounded-xl border-2 font-display font-bold text-xs cursor-pointer transition-colors ${
                      trackId === t.id
                        ? 'bg-sky-50 border-sky-500 text-sky-800'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-bold text-slate-700 block">Warna Avatar</span>
              <div className="flex flex-wrap gap-2.5">
                {CHILD_AVATAR_COLORS.map((c) => {
                  const selected = avatarColor === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setAvatarColor(c.id)}
                      aria-label={`Warna ${c.label}`}
                      className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-transform ${
                        c.bg
                      } ${selected ? 'ring-4 ring-slate-300 scale-110' : 'opacity-80 hover:opacity-100'}`}
                    >
                      {selected && <Check className={`w-4 h-4 stroke-[3] ${c.text}`} />}
                    </button>
                  );
                })}
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                {errorMsg}
              </div>
            )}

            <div className="flex gap-2.5 pt-1">
              {!isOnboarding && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setView('list');
                    setErrorMsg('');
                  }}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-display font-bold text-sm cursor-pointer"
                >
                  Kembali
                </button>
              )}
              <button
                type="submit"
                disabled={busy}
                className="flex-1 py-3 px-4 rounded-xl bg-sky-500 hover:bg-sky-400 border-b-4 border-sky-700 text-white font-display font-bold text-sm flex items-center justify-center gap-2 btn-tactile cursor-pointer disabled:opacity-60"
              >
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                {isOnboarding
                  ? 'Mulai Belajar!'
                  : view === 'edit'
                  ? 'Simpan Perubahan'
                  : 'Simpan Anak'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
