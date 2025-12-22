## 2024-05-23 - Unbounded Firestore Queries in Background Jobs
**Learning:** Background jobs that process user activity often rely on time-based queries (e.g., "last 30 days"). Without an explicit `.limit()`, highly active users can return thousands of documents, causing memory spikes and wasted read quotas.
**Action:** Always add a safety `.limit()` to Firestore queries, even when using time ranges. For analysis tasks, a sample size (e.g., 100) is often sufficient.

## 2024-05-23 - Sequential Processing in Background Jobs
**Learning:** Iterating through users sequentially in background jobs (e.g., `for (const user of users) { await ... }`) can be extremely slow if the loop involves I/O operations like database or API calls. This creates a bottleneck where the job takes longer as the user base grows.
**Action:** Use batching with `Promise.all` (e.g., processing 5-10 users concurrently) to significantly improve throughput while respecting rate limits.
