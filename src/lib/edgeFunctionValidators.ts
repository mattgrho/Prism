/**
 * Centralized validators for edge function responses.
 * Ensures all responses have expected shapes before use in hooks/components.
 */

export interface SafeBetaAccess {
  is_beta: boolean;
  modules: string[];
  expires_at?: string;
  expired?: boolean;
}

export interface SafeSubscriptionStatus {
  plan: string;
  status: string;
  stripe_customer_id?: string;
  stripe_subscription_id?: string;
  current_period_end?: string;
}

export interface SafeBetaInviteValidation {
  valid: boolean;
  email: string;
  modules: string[];
  expires_at: string;
  status: string;
}

export function validateBetaAccess(data: unknown): SafeBetaAccess {
  if (!data || typeof data !== 'object') {
    return { is_beta: false, modules: [] };
  }
  const d = data as Record<string, unknown>;
  return {
    is_beta: Boolean(d.is_beta),
    modules: Array.isArray(d.modules) ? d.modules : [],
    expires_at: typeof d.expires_at === 'string' ? d.expires_at : undefined,
    expired: typeof d.expired === 'boolean' ? d.expired : undefined,
  };
}

export function validateSubscriptionStatus(data: unknown): SafeSubscriptionStatus {
  if (!data || typeof data !== 'object') {
    return { plan: 'free', status: 'active' };
  }
  const d = data as Record<string, unknown>;
  return {
    plan: typeof d.plan === 'string' ? d.plan : 'free',
    status: typeof d.status === 'string' ? d.status : 'active',
    stripe_customer_id: typeof d.stripe_customer_id === 'string' ? d.stripe_customer_id : undefined,
    stripe_subscription_id: typeof d.stripe_subscription_id === 'string' ? d.stripe_subscription_id : undefined,
    current_period_end: typeof d.current_period_end === 'string' ? d.current_period_end : undefined,
  };
}

export function validateBetaInvite(data: unknown): SafeBetaInviteValidation | null {
  if (!data || typeof data !== 'object') return null;
  const d = data as Record<string, unknown>;
  return {
    valid: Boolean(d.valid),
    email: typeof d.email === 'string' ? d.email : '',
    modules: Array.isArray(d.modules) ? d.modules : [],
    expires_at: typeof d.expires_at === 'string' ? d.expires_at : '',
    status: typeof d.status === 'string' ? d.status : '',
  };
}
