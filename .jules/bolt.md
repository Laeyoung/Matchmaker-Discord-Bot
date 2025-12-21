## 2024-05-23 - Unbounded Firestore Queries in Background Jobs
**Learning:** Background jobs that process user activity often rely on time-based queries (e.g., "last 30 days"). Without an explicit `.limit()`, highly active users can return thousands of documents, causing memory spikes and wasted read quotas.
**Action:** Always add a safety `.limit()` to Firestore queries, even when using time ranges. For analysis tasks, a sample size (e.g., 100) is often sufficient.
