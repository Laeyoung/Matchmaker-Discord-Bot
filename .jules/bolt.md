## 2024-05-23 - Unbounded Firestore Queries in Background Jobs
**Learning:** Background jobs that process user activity often rely on time-based queries (e.g., "last 30 days"). Without an explicit `.limit()`, highly active users can return thousands of documents, causing memory spikes and wasted read quotas.
**Action:** Always add a safety `.limit()` to Firestore queries, even when using time ranges. For analysis tasks, a sample size (e.g., 100) is often sufficient.

## 2025-01-27 - Batch Processing and Concurrency in Cron Jobs
**Learning:** Sequential processing of large user bases in cron jobs leads to timeouts and inefficient resource usage. Fetching all users into memory (`getAllUsers`) is an anti-pattern.
**Action:** Use database-level limits (`limit()`) combined with sorting (`orderBy('last_analyzed_at')`) to process data in manageable batches. Implement chunked concurrency (e.g., `Promise.all` with a small batch size) to speed up IO-bound operations without overwhelming services.
