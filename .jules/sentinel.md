## 2025-12-20 - Prompt Injection Protection
**Vulnerability:** User input was directly concatenated into AI prompts in `src/services/ai.ts`, allowing potential prompt injection attacks where a user could override system instructions.
**Learning:** Concatenating user strings directly into LLM prompts without delimiters makes the system vulnerable to instruction override.
**Prevention:** Use explicit delimiters (like `"""` or XML-style tags like `<input>`) around user-controlled content and explicitly instruct the model to treat that section as data only.

## 2024-05-22 - Sanitization of Delimiters in AI Prompts
**Vulnerability:** Even with delimiters, if user input contains the delimiters themselves (e.g. `"""` or `</tag>`), they can break out of the data block and inject instructions.
**Learning:** Delimiters alone are insufficient if the input is not sanitized to remove/escape those delimiters.
**Prevention:** Implement a sanitization layer that strips or escapes the specific delimiters used in the prompt template before insertion.
