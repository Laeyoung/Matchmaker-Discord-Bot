## 2025-12-20 - Prompt Injection Protection
**Vulnerability:** User input was directly concatenated into AI prompts in `src/services/ai.ts`, allowing potential prompt injection attacks where a user could override system instructions.
**Learning:** Concatenating user strings directly into LLM prompts without delimiters makes the system vulnerable to instruction override.
**Prevention:** Use explicit delimiters (like `"""` or XML-style tags like `<input>`) around user-controlled content and explicitly instruct the model to treat that section as data only.
