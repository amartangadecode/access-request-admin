import type { AccessRequest, DecisionOutcome, DecisionValue } from '@ping/api-client/access-requests';
import { REQUEST_STATUS } from '@ping/api-client/access-requests';
import { describe, expect, expectTypeOf, it } from 'vitest';
import * as policy from '../src';

/*
 * The policy has no runtime dependencies, so it spells out the values it
 * needs. This test (dev-only) fails if they ever drift from the contract.
 */
describe('policy matches the Access Requests contract', () => {
  it('decision types are the generated ones', () => {
    expectTypeOf<policy.DecisionValue>().toEqualTypeOf<DecisionValue>();
    expectTypeOf<policy.DecisionOutcome>().toEqualTypeOf<DecisionOutcome>();
  });

  it('a generated request satisfies the shapes the rules read', () => {
    expectTypeOf<AccessRequest>().toMatchTypeOf<Parameters<typeof policy.isDecidable>[0]>();
    expectTypeOf<AccessRequest>().toMatchTypeOf<Parameters<typeof policy.requiresJustification>[1]>();
  });

  it('"pending" is the contract\'s PENDING', () => {
    expect(policy.isDecidable({ status: REQUEST_STATUS.PENDING })).toBe(true);
    expect(policy.isDecidable({ status: REQUEST_STATUS.APPROVED })).toBe(false);
  });
});
