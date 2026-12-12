import { describe, expect, it } from 'vitest';
import { getParam, oneOf, positiveInt, setParams } from './url';

describe('getParam', () => {
  it('distinguishes absent (undefined) from present-but-empty ("")', () => {
    const params = new URLSearchParams('status=&page=2');
    expect(getParam(params, 'missing')).toBeUndefined();
    expect(getParam(params, 'status')).toBe('');
    expect(getParam(params, 'page')).toBe('2');
  });
});

describe('setParams', () => {
  it('sets, replaces and removes keys, keeping the rest and not mutating the input', () => {
    const params = new URLSearchParams('a=1&b=2&keep=yes');
    const next = setParams(params, { a: '9', b: undefined, c: '' });
    expect(next.toString()).toBe('a=9&keep=yes&c=');
    expect(params.toString()).toBe('a=1&b=2&keep=yes');
  });
});

describe('oneOf', () => {
  it('returns the value only when it is allowed', () => {
    expect(oneOf('b', ['a', 'b'])).toBe('b');
    expect(oneOf('c', ['a', 'b'])).toBeUndefined();
    expect(oneOf(undefined, ['a'])).toBeUndefined();
  });
});

describe('positiveInt', () => {
  it.each([
    ['3', 3],
    ['120', 120],
    ['0', undefined],
    ['-3', undefined],
    ['3.5', undefined],
    ['03', undefined],
    ['abc', undefined],
    [undefined, undefined],
  ])('%j → %j', (value, expected) => {
    expect(positiveInt(value)).toBe(expected);
  });
});
