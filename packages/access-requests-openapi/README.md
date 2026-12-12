# @ping/access-requests-openapi

The OpenAPI 3.1 contract of the Access Requests service: the source of truth
for the service implementation and every client. It contains only the
contract; consumers generate their own code from it.

```js
// Resolve the file through the package (works the same from a registry):
require.resolve('@ping/access-requests-openapi/openapi.yaml');
```

Each consumer generates its own types from it (`npm run generate` at the root
runs them all):

- `apps/api`: the server's view of its contract (`src/contract/schema.gen.ts`)
- `@ping/api-client`: the client types (`src/access-requests/schema.gen.ts`)

Outside the monorepo it would be published with a version, and consumers
would pin it.
