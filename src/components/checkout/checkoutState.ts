import { CHECKOUT_FAILED, CHECKOUT_OPENING, CHECKOUT_UNAVAILABLE } from '../../config/paddleClient';

export type CheckoutPhase = 'unavailable' | 'loading' | 'ready' | 'failed';

export function cardActionLabel(isSelected: boolean): string {
  return isSelected ? 'Ödemeye geç' : 'Bu planı seç';
}

export function canLaunchCheckout(phase: CheckoutPhase, isSelected: boolean): boolean {
  return phase === 'ready' && isSelected;
}

export function shouldRenderPlanCards(transactionId: string | null): boolean {
  return transactionId === null;
}

export function shouldCallCheckoutOpen(input: {
  transactionId: string | null;
  phase: CheckoutPhase;
  isSelected: boolean;
  userClickedLaunch: boolean;
}): boolean {
  if (input.transactionId) return false;
  if (!input.userClickedLaunch) return false;
  return canLaunchCheckout(input.phase, input.isSelected);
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
