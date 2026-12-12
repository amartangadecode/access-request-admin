# @ping/core

Domain-agnostic design system: tokens and accessible components. Components
define the data they accept and the events they emit; where that data comes
from (URL, API) and what happens next is the app's job.

```
src/
  design-system/      tokens (colors, spacing, type, shape, motion), reset, utilities
  components/
    primitives/      built only from HTML + tokens; import no other core component
    composite/       built from other core components
  hooks/              generic UI hooks (useDebouncedCallback); no domain, URL or data knowledge
  utils/format.ts     display formatting: dates, empty values ("—"), humanized codes
  utils/date.ts       calendar days between dates, due-date urgency (overdue / due soon)
  utils/url.ts        read/write URL query strings, parse their values safely (no router dependency)
```

## Tiers

The tier is decided by dependencies, not by size or complexity, so it has one
answer and a test enforces it (`test/architecture.test.ts`):

- **Primitives** import no other core component.
- **Composite** components are composed from other core components.
- Core imports nothing from the rest of the workspace.

| Primitives                                                                                                                             | Composite                                                                                                                                     |
| -------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Avatar, Badge, Breadcrumbs, Button, Chip, Dialog, Drawer, Input, Menu, PageLayout, Select, SideNav, Skeleton, Spinner, Table, TextArea | Filter (Input, Select, Button), Pagination (Button, Select), Header (Menu, Avatar), QueryTable (Filter, Table, Pagination, Skeleton, Spinner) |

PageLayout is a primitive: it takes the header and sidebar as slots and
imports no core component itself.

## Using it

```ts
import '@ping/core/styles.css'; // once, at the app root
import { Button } from '@ping/core/primitives/Button';
import { QueryTable } from '@ping/core/composite/QueryTable';
import { useDebouncedCallback } from '@ping/core/hooks';
import { formatDate, orEmpty } from '@ping/core/format';
import { getParam, setParams } from '@ping/core/url';
```

Each component is its own entry point, so an app bundles (and loads the CSS
of) only what it imports.

## Conventions

- One folder per component: `X.tsx`, `X.types.ts`, `X.module.css`,
  `X.stories.tsx`, `X.test.tsx`, `index.ts`.
- All copy and data come through props; there are no hardcoded strings.
- Styles use semantic tokens only, inside `@layer core`, so app styles win.
- Accessibility is part of each component; tests query by role and run axe.

```bash
npm run storybook -w @ping/core     # http://localhost:6006
```
