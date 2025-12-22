## 2024-05-23 - [Discord Embeds vs Plain Text]
**Learning:** Users perceive "official" bot responses much better when wrapped in Embeds with semantic colors (e.g., Green/Mint for summaries, Blue/Blurple for results) compared to plain text. Even without functionality changes, the visual container adds authority and clarity.
**Action:** Default to using `EmbedBuilder` for any response that contains structured data (lists, summaries, profiles) rather than using markdown lists in plain strings. Use plain text only for quick conversational replies or errors.
