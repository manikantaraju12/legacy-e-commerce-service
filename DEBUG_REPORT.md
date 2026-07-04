## Race Condition

The original checkout flow read product stock, calculated the next value in application memory, and wrote it back without any database-level coordination. When multiple requests arrived at nearly the same time, both could observe the same stock value and each would persist the same decremented value, causing overselling and inconsistent inventory state. The fix uses a transaction with a row-level lock via SELECT ... FOR UPDATE so inventory updates are serialized for a single product until the stock check and decrement complete.

## Memory Leak

The legacy service had a data processing path that retained large temporary payloads in memory instead of releasing them once the request finished. That pattern causes memory pressure to rise over time and can eventually trigger container memory pressure or out-of-memory conditions under sustained load. The refactor uses a bounded cache and keeps the processing path stateless, which prevents unbounded retention while still preserving a small amount of telemetry for debugging.

## N+1 Query

The legacy order retrieval flow fetched orders first and then executed additional queries per order to load related items, which scales poorly as the dataset grows. The endpoint now issues a single SQL query with joins and assembles the nested response structure in memory, avoiding the repeated round-trips and keeping the request latency predictable.

## Business Logic

The discount logic was overly permissive and did not handle edge cases such as negative totals or discount values outside the valid $[0, 1]$ range. The discount calculation was extracted into a dedicated pure function and normalized so totals remain non-negative and the behavior is consistent across zero, full, and invalid input cases.

## Code Quality

The original order handling flow mixed routing, database coordination, and business logic in a single place, which made it difficult to reason about and test. The service was split into clear modules for routing, inventory updates, order creation, and discount calculations, and the entry point was simplified so the app can be started and tested without hidden side effects.
