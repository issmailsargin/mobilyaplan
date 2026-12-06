import type { AuthenticatedIdentity } from '../../config/authSession';

export type ProfileLang = 'tr' | 'en';

export function displayNameFromIdentity(identity: AuthenticatedIdentity): string {
  const fullName = [identity.firstname?.trim(), identity.lastname?.trim()]
    .filter((part): part is string => Boolean(part))
    .join(' ');
  if (fullName) return fullName;

  const atIndex = identity.email.indexOf('@');
  if (atIndex > 0) {
    return identity.email.slice(0, atIndex);
  }
  return identity.email;
}

export function initialsFromIdentity(identity: AuthenticatedIdentity): string {
  const first = identity.firstname?.trim();
  const last = identity.lastname?.trim();
  if (first && last) {
    return `${first[0]}${last[0]}`.toUpperCase();
  }
  if (first) {
    return first[0].toUpperCase();
  }
  const emailChar = identity.email.trim()[0];
  return emailChar ? emailChar.toUpperCase() : 'U';
}

export function editionLabel(edition: string | null, lang: ProfileLang): string {
  const normalized = edition?.trim().toUpperCase() ?? '';
  switch (normalized) {
    case 'PREMIUM':
      return 'CNC Post (Premium)';
    case 'STANDARD':
      return lang === 'tr' ? 'Standart' : 'Standard';
    case 'TRIAL':
      return lang === 'tr' ? 'Deneme Sürümü' : 'Free Trial';
    case 'FREE':
      return lang === 'tr' ? 'Ücretsiz' : 'Free';
    case 'ADMIN':
      return 'Admin';
    default:
      return lang === 'tr' ? 'Plan Yok' : 'No Plan';
  }
}

function parseDateValue(raw: string | null): Date | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(trimmed)
    ? trimmed.replace(' ', 'T')
    : trimmed;
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function formatProfileDate(raw: string | null, lang: ProfileLang): string | null {
  const date = parseDateValue(raw);
  if (!date) return null;
  return new Intl.DateTimeFormat(lang === 'tr' ? 'tr-TR' : 'en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function subscriptionStatusLabel(
  identity: AuthenticatedIdentity,
  lang: ProfileLang,
  now: Date = new Date(),
): string {
  const paddleStatus = identity.paddleStatus?.trim().toLowerCase() ?? '';
  switch (paddleStatus) {
    case 'active':
      return lang === 'tr' ? 'Aktif Abonelik' : 'Active Subscription';
    case 'trialing':
      return lang === 'tr' ? 'Deneme Sürümü Aktif' : 'Trial Active';
    case 'past_due':
      return lang === 'tr' ? 'Ödeme Gecikti' : 'Payment Past Due';
    case 'paused':
      return lang === 'tr' ? 'Duraklatıldı' : 'Paused';
    case 'canceled':
      return lang === 'tr' ? 'İptal Edildi' : 'Canceled';
    default:
      break;
  }

  const expiry = parseDateValue(identity.expiresAt);
  const isExpired = expiry !== null && expiry.getTime() < now.getTime();

  if (identity.isTrial === true) {
    if (isExpired) {
      return lang === 'tr' ? 'Süresi Doldu' : 'Expired';
    }
    return lang === 'tr' ? 'Ücretsiz Deneme Aktif' : 'Free Trial Active';
  }

  const paymentStatus = identity.paymentStatus?.trim().toUpperCase() ?? '';
  if (paymentStatus === 'PAID' || paymentStatus === 'ACTIVE') {
    return isExpired
      ? lang === 'tr'
        ? 'Süresi Doldu'
        : 'Expired'
      : lang === 'tr'
        ? 'Aktif'
        : 'Active';
  }

  if (paymentStatus === 'NOT_PAID') {
    return isExpired
      ? lang === 'tr'
        ? 'Süresi Doldu'
        : 'Expired'
      : lang === 'tr'
        ? 'Ödeme Bekleniyor'
        : 'Pending Payment';
  }

  return lang === 'tr' ? 'Durum Bilinmiyor' : 'Unknown';
}
