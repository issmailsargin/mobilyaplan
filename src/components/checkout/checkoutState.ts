import { CHECKOUT_FAILED, CHECKOUT_OPENING, CHECKOUT_UNAVAILABLE } from '../../config/paddleClient';

export type CheckoutPhase = 'unavailable' | 'loading' | 'ready' | 'failed';
export type AuthPhase = 'checking' | 'redirecting' | 'auth_required' | 'authenticated' | 'error';

export function cardActionLabel(isSelected: boolean): string {
  return isSelected ? 'Ödemeye geç' : 'Bu planı seç';
}

export function resolveUnauthenticatedAction(input: {
  transactionId: string | null;
  authError: boolean;
}): 'bypass' | 'redirect' | 'prompt' {
  if (input.transactionId) return 'bypass';
  if (input.authError) return 'prompt';
  return 'redirect';
}

export function canLaunchCheckout(
  phase: CheckoutPhase,
  isSelected: boolean,
  authPhase: AuthPhase = 'authenticated',
): boolean {
  return authPhase === 'authenticated' && phase === 'ready' && isSelected;
}

export function shouldRenderPlanCards(transactionId: string | null): boolean {
  return transactionId === null;
}

export function shouldCallCheckoutOpen(input: {
  transactionId: string | null;
  phase: CheckoutPhase;
  isSelected: boolean;
  userClickedLaunch: boolean;
  authPhase?: AuthPhase;
}): boolean {
  if (input.transactionId) return false;
  if (!input.userClickedLaunch) return false;
  return canLaunchCheckout(input.phase, input.isSelected, input.authPhase ?? 'authenticated');
}

export function shouldAutoOpenCheckout(input: {
  launch: boolean;
  transactionId: string | null;
  phase: CheckoutPhase;
  plan: string | null;
  alreadyOpened: boolean;
  authPhase?: AuthPhase;
}): boolean {
  if ((input.authPhase ?? 'authenticated') !== 'authenticated') return false;
  if (input.alreadyOpened) return false;
  if (!input.launch) return false;
  if (input.transactionId) return false;
  if (input.phase !== 'ready') return false;
  return input.plan !== null && input.plan.length > 0;
}

export function statusMessage(input: {
  phase: CheckoutPhase;
  transactionId: string | null;
  eventMessage: string | null;
}): string | null {
  if (input.phase === 'unavailable') return CHECKOUT_UNAVAILABLE;
  if (input.eventMessage) return input.eventMessage;
  if (input.phase === 'failed') return CHECKOUT_FAILED;
  if (input.transactionId) return CHECKOUT_OPENING;
  return null;
}
