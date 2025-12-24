## 2024-05-23 - Friendly Error States
**Learning:** Users often hit "dead ends" with generic error messages like "No matches found." Adding empathetic language ("아쉽게도...", "죄송합니다") and specific calls-to-action (e.g., "Try updating your profile") transforms a frustration into a guided next step.
**Action:** Always include a "next step" or suggestion in empty states or error messages, rather than just stating the failure.
## 2024-05-23 - Immediate Feedback on Profile Updates
**Learning:** Users are more confident when they see the result of their actions immediately. Adding a formatted Embed response to the profile update command confirms their data was saved correctly and processed (cleaning up formatting).
**Action:** Always provide visual confirmation for data-entry commands, showing the final state of the data.
## 2024-05-24 - Relative Time for Context
**Learning:** Static dates (e.g., "2023-01-01 12:00") require mental calculation to understand "how long ago". Using Discord's `<t:TIMESTAMP:R>` dynamic relative timestamp (e.g., "2 days ago") instantly provides context and urgency.
**Action:** Use relative timestamps for "Last Updated" or "Last Analyzed" fields to make the data more human-readable.
