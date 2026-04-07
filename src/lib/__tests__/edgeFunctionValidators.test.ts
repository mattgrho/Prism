import { describe, it, expect } from 'vitest';
import {
  validateBetaAccess,
  validateSubscriptionStatus,
  validateBetaInvite,
} from '../edgeFunctionValidators';

describe('validateBetaAccess', () => {
  it('returns safe defaults for null input', () => {
    expect(validateBetaAccess(null)).toEqual({ is_beta: false, modules: [] });
  });

  it('returns safe defaults for undefined input', () => {
    expect(validateBetaAccess(undefined)).toEqual({ is_beta: false, modules: [] });
  });

  it('returns safe defaults for non-object input', () => {
    expect(validateBetaAccess('string')).toEqual({ is_beta: false, modules: [] });
    expect(validateBetaAccess(42)).toEqual({ is_beta: false, modules: [] });
  });

  it('coerces is_beta to boolean', () => {
    expect(validateBetaAccess({ is_beta: 1 }).is_beta).toBe(true);
    expect(validateBetaAccess({ is_beta: 0 }).is_beta).toBe(false);
    expect(validateBetaAccess({ is_beta: '' }).is_beta).toBe(false);
    expect(validateBetaAccess({ is_beta: 'yes' }).is_beta).toBe(true);
  });

  it('coerces modules to empty array if not an array', () => {
    expect(validateBetaAccess({ is_beta: true, modules: 'not-an-array' }).modules).toEqual([]);
    expect(validateBetaAccess({ is_beta: true, modules: 42 }).modules).toEqual([]);
    expect(validateBetaAccess({ is_beta: true, modules: null }).modules).toEqual([]);
  });

  it('preserves valid modules array', () => {
    const result = validateBetaAccess({ is_beta: true, modules: ['mod1', 'mod2'] });
    expect(result.modules).toEqual(['mod1', 'mod2']);
  });

  it('handles expires_at correctly', () => {
    expect(validateBetaAccess({ expires_at: '2026-12-31' }).expires_at).toBe('2026-12-31');
    expect(validateBetaAccess({ expires_at: 123 }).expires_at).toBeUndefined();
    expect(validateBetaAccess({}).expires_at).toBeUndefined();
  });

  it('handles expired field correctly', () => {
    expect(validateBetaAccess({ expired: true }).expired).toBe(true);
    expect(validateBetaAccess({ expired: false }).expired).toBe(false);
    expect(validateBetaAccess({ expired: 'yes' }).expired).toBeUndefined();
    expect(validateBetaAccess({}).expired).toBeUndefined();
  });
});

describe('validateSubscriptionStatus', () => {
  it('returns safe defaults for null input', () => {
    expect(validateSubscriptionStatus(null)).toEqual({ plan: 'free', status: 'active' });
  });

  it('returns safe defaults for undefined input', () => {
    expect(validateSubscriptionStatus(undefined)).toEqual({ plan: 'free', status: 'active' });
  });

  it('returns safe defaults for non-object input', () => {
    expect(validateSubscriptionStatus(42)).toEqual({ plan: 'free', status: 'active' });
  });

  it('extracts valid plan and status', () => {
    const result = validateSubscriptionStatus({
      plan: 'pro',
      status: 'active',
      stripe_customer_id: 'cus_123',
      stripe_subscription_id: 'sub_456',
      current_period_end: '2026-12-31',
    });
    expect(result).toEqual({
      plan: 'pro',
      status: 'active',
      stripe_customer_id: 'cus_123',
      stripe_subscription_id: 'sub_456',
      current_period_end: '2026-12-31',
    });
  });

  it('defaults plan to "free" and status to "active" for non-string values', () => {
    const result = validateSubscriptionStatus({ plan: 123, status: null });
    expect(result.plan).toBe('free');
    expect(result.status).toBe('active');
  });

  it('omits optional string fields when not strings', () => {
    const result = validateSubscriptionStatus({
      plan: 'pro',
      status: 'active',
      stripe_customer_id: 123,
      stripe_subscription_id: null,
      current_period_end: undefined,
    });
    expect(result.stripe_customer_id).toBeUndefined();
    expect(result.stripe_subscription_id).toBeUndefined();
    expect(result.current_period_end).toBeUndefined();
  });
});

describe('validateBetaInvite', () => {
  it('returns null for null input', () => {
    expect(validateBetaInvite(null)).toBeNull();
  });

  it('returns null for undefined input', () => {
    expect(validateBetaInvite(undefined)).toBeNull();
  });

  it('returns null for non-object input', () => {
    expect(validateBetaInvite('string')).toBeNull();
  });

  it('extracts valid beta invite data', () => {
    const result = validateBetaInvite({
      valid: true,
      email: 'user@example.com',
      modules: ['mod1'],
      expires_at: '2026-12-31',
      status: 'pending',
    });
    expect(result).toEqual({
      valid: true,
      email: 'user@example.com',
      modules: ['mod1'],
      expires_at: '2026-12-31',
      status: 'pending',
    });
  });

  it('coerces missing fields to safe defaults', () => {
    const result = validateBetaInvite({});
    expect(result).toEqual({
      valid: false,
      email: '',
      modules: [],
      expires_at: '',
      status: '',
    });
  });

  it('coerces non-array modules to empty array', () => {
    const result = validateBetaInvite({ modules: 'single' });
    expect(result!.modules).toEqual([]);
  });
});
