# @ping/access-requests-openapi

Versions follow semver for the contract: a breaking change (removed or renamed
field, newly required parameter, narrowed enum) is a new major version.

## 1.0.0

- `GET /requests` with status, type, riskFlag and search filters; sorting by
  requestedAt, dueDate, requester, resource or priority; page/pageSize paging.
- `GET /requests/{requestId}`.
- `POST /requests/{requestId}/decision` with optimistic concurrency (`version`)
  and STALE_VERSION / ALREADY_DECIDED (409) and JUSTIFICATION_REQUIRED (422).
- `POST /requests/bulk-decision` with per-item results.
