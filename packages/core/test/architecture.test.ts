/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/*
 * The two tiers of core, enforced:
 * - primitives import no other core component (only HTML, tokens, utils)
 * - composite components are built from other core components
 * and core imports nothing from the rest of the workspace.
 * Stories and tests may compose freely, so they are not checked.
 */
const SRC = resolve(dirname(fileURLToPath(import.meta.url)), '../src/components');
const TIERS = ['primitives', 'composite'] as const;
type Tier = (typeof TIERS)[number];

interface SourceFile {
  tier: Tier;
  component: string;
  path: string;
  imports: string[];
}

function sourceFiles(): SourceFile[] {
  return TIERS.flatMap((tier) =>
    readdirSync(join(SRC, tier)).flatMap((component) =>
      readdirSync(join(SRC, tier, component))
        .filter((file) => /\.tsx?$/.test(file) && !/\.(test|stories)\.tsx?$/.test(file))
        .map((file) => {
          const path = join(SRC, tier, component, file);
          const imports = [...readFileSync(path, 'utf8').matchAll(/from '([^']+)'/g)].map((m) => m[1]!);
          return { tier, component, path, imports };
        }),
    ),
  );
}

/** The core component a relative import points at, if any. */
function targetComponent(file: SourceFile, specifier: string): { tier: Tier; component: string } | undefined {
  if (!specifier.startsWith('.')) return undefined;
  const [tier, component] = relative(SRC, resolve(dirname(file.path), specifier)).split('/');
  return TIERS.includes(tier as Tier) && component ? { tier: tier as Tier, component } : undefined;
}

const files = sourceFiles();
const where = (f: SourceFile) => relative(SRC, f.path);

describe('core architecture', () => {
  it('primitives import no other core component', () => {
    const violations = files
      .filter((f) => f.tier === 'primitives')
      .flatMap((f) =>
        f.imports
          .map((spec) => ({ spec, target: targetComponent(f, spec) }))
          .filter(({ target }) => target && target.component !== f.component)
          .map(({ spec }) => `${where(f)} imports ${spec}`),
      );
    expect(violations).toEqual([]);
  });

  it('every composite component is built from other core components', () => {
    const composites = [...new Set(files.filter((f) => f.tier === 'composite').map((f) => f.component))];
    const standalone = composites.filter(
      (component) =>
        !files
          .filter((f) => f.tier === 'composite' && f.component === component)
          .some((f) =>
            f.imports.some((spec) => {
              const target = targetComponent(f, spec);
              return target && target.component !== component;
            }),
          ),
    );
    // A "composite" that composes nothing belongs in primitives.
    expect(standalone).toEqual([]);
  });

  it('core imports nothing from the rest of the workspace', () => {
    const violations = files.flatMap((f) =>
      f.imports.filter((spec) => spec.startsWith('@ping/')).map((spec) => `${where(f)} imports ${spec}`),
    );
    expect(violations).toEqual([]);
  });
});
