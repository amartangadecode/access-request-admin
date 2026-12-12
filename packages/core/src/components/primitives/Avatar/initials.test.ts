import { describe, expect, it } from 'vitest';
import { initials } from './initials';

describe('initials', () => {
  it.each([
    ['Jordan Lee', 'JL'],
    ['jordan lee', 'JL'],
    ['Madonna', 'M'],
    ['Mary Ann Smith', 'MS'],
    ['  Jordan   Lee  ', 'JL'],
    ['Élodie Ångström', 'ÉÅ'],
    ['', ''],
    ['   ', ''],
  ])('%j → %j', (name, expected) => {
    expect(initials(name)).toBe(expected);
  });
});
