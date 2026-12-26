import { UserProfile } from '../types/math';

export const ADMIN_EMAIL = 'miqbalsyachjaya@gmail.com';
export const DEFAULT_MAX_DEVICES = 2;
export const DEFAULT_MAX_CHILDREN = 1;
export const ADMIN_DEFAULT_MAX_CHILDREN = 5;

export function getMaxChildren(profile: UserProfile | null, isAdmin: boolean): number {
  if (typeof profile?.maxChildren === 'number' && Number.isFinite(profile.maxChildren)) {
    return Math.max(1, Math.min(5, Math.round(profile.maxChildren)));
  }
  if (isAdmin || profile?.role === 'admin') {
    return ADMIN_DEFAULT_MAX_CHILDREN;
  }
  return DEFAULT_MAX_CHILDREN;
}

export function isAdminEmail(email: string | null | undefined, emailVerified: boolean | undefined): boolean {
  if (!email || !emailVerified) return false;
  return email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
}

export function isProfileExpired(profile: UserProfile | null): boolean {
  if (!profile) return true;
  if (profile.subscriptionPlan === 'lifetime') return false;
  if (!profile.subscriptionExpiresAt) return false;
  const expiresMs =
    typeof profile.subscriptionExpiresAt === 'object' &&
    'toMillis' in profile.subscriptionExpiresAt &&
    typeof profile.subscriptionExpiresAt.toMillis === 'function'
      ? profile.subscriptionExpiresAt.toMillis()
      : profile.subscriptionExpiresAt instanceof Date
      ? profile.subscriptionExpiresAt.getTime()
      : null;
  if (expiresMs === null) return false;
  return expiresMs <= Date.now();
}

export function hasFullAccess(
  profile: UserProfile | null,
  isAdmin: boolean
): boolean {
  if (isAdmin) return true;
  if (!profile) return false;
  if (profile.role === 'admin') return true;
  if (profile.subscriptionStatus !== 'active') return false;
  return !isProfileExpired(profile);
}

export function getSubscriptionBadge(
  profile: UserProfile | null,
  isAdmin: boolean
): { label: string; tone: 'admin' | 'lifetime' | 'active' | 'expired' | 'revoked' | 'free' } {
  if (isAdmin || profile?.role === 'admin') {
    return { label: 'Admin', tone: 'admin' };
  }
  if (!profile) {
    return { label: 'Tamu', tone: 'free' };
  }
  if (profile.subscriptionStatus === 'revoked') {
    return { label: 'Dinonaktifkan', tone: 'revoked' };
  }
  if (profile.subscriptionStatus === 'active') {
    if (profile.subscriptionPlan === 'lifetime') {
      return { label: 'Akses Seumur Hidup', tone: 'lifetime' };
    }
    if (isProfileExpired(profile)) {
      return { label: 'Masa Aktif Habis', tone: 'expired' };
    }
    if (profile.subscriptionPlan === 'yearly') {
      return { label: 'Paket Tahunan', tone: 'active' };
    }
    if (profile.subscriptionPlan === 'monthly') {
      return { label: 'Paket Bulanan', tone: 'active' };
    }
    return { label: 'Akses Penuh', tone: 'active' };
  }
  return { label: 'Gratis (Coba)', tone: 'free' };
}

export function isMathUnitUnlocked(unitId: string, fullAccess: boolean): boolean {
  if (fullAccess) return true;
  return /^(tka|tkb|sd1)-u[12]$/.test(unitId);
}

export function isPhonicsStageUnlocked(stage: number, fullAccess: boolean): boolean {
  if (fullAccess) return true;
  return stage === 1;
}

export function isPhonicsUnitUnlocked(unitId: string, fullAccess: boolean): boolean {
  if (fullAccess) return true;
  return unitId === 'ph-unit-1' || unitId === 'ph-unit-2' || unitId === 'ph-unit-3';
}

export function isPhonicsLessonUnlocked(lessonId: string, fullAccess: boolean): boolean {
  if (fullAccess) return true;
  return (
    /^ph-u[123]-/.test(lessonId) ||
    lessonId === 'ph-unit-1-review' ||
    lessonId === 'ph-unit-2-review' ||
    lessonId === 'ph-unit-3-review'
  );
}

export function isIqroVolumeUnlocked(volume: number, fullAccess: boolean): boolean {
  if (fullAccess) return true;
  return volume === 1;
}

export function isIqroLessonUnlocked(lessonId: string, fullAccess: boolean): boolean {
  if (fullAccess) return true;
  return (
    lessonId.startsWith('iq-1-') ||
    lessonId.startsWith('iq1-') ||
    lessonId === 'iqro-unit-1-review' ||
    lessonId === 'iqro-unit-2-review' ||
    lessonId === 'iqro-unit-3-review'
  );
}
