## 2024-05-24 - AI Prompt Injection Mitigation
**Vulnerability:** User inputs (messages, queries) were directly interpolated into AI prompts, allowing for potential prompt injection where a user could manipulate the AI's instructions.
**Learning:** Even with helpful assistants, treating user input as instructions rather than data creates a security risk. LLMs follow instructions in the prompt, regardless of source.
**Prevention:**
1. Wrap user inputs in explicit XML tags (e.g., `<logs>`, `<query>`).
2. Explicitly instruct the model to treat content within these tags as data/logs to be analyzed and to ignore any instructions found within them.
