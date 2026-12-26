import { describe, expect, it } from 'vitest';
import { hasPermission } from './permissions';

describe('Frontend Role-Permission Matrix', () => {
  it('enforces strict role action separation across all 5 roles', () => {
    expect(hasPermission('OFFICER', 'CASE_CREATE')).toBe(true);
    expect(hasPermission('OFFICER', 'ORDER_ISSUE')).toBe(false);

    expect(hasPermission('SUPERVISOR', 'ORDER_ISSUE')).toBe(true);
    expect(hasPermission('SUPERVISOR', 'PROSECUTION_APPROVE_STEP_2')).toBe(true);
    expect(hasPermission('SUPERVISOR', 'PAYMENT_RECORD')).toBe(false);
    expect(hasPermission('SUPERVISOR', 'PROSECUTION_REFER')).toBe(false);

    expect(hasPermission('COMMANDER', 'PROSECUTION_APPROVE_STEP_3')).toBe(true);
    expect(hasPermission('COMMANDER', 'PROSECUTION_REFER')).toBe(true);
    expect(hasPermission('COMMANDER', 'PROSECUTION_APPROVE_STEP_2')).toBe(false);

    expect(hasPermission('FINANCE', 'PAYMENT_RECORD')).toBe(true);
    expect(hasPermission('FINANCE', 'CASE_CREATE')).toBe(false);

    expect(hasPermission('ADMIN', 'USER_MANAGE')).toBe(true);
    expect(hasPermission('ADMIN', 'ORDER_ISSUE')).toBe(false);
  });
});
