# Input

Text inputs with a label above: white with a soft shadow on the page, beige when inside a white card.

## Use
- Label above in `label` style, sentence case ("Email", "PIN code").
- On the page: `.input.plain` (white, `--shadow-rest`). Inside a card: `--field` fill, no border.
- Leading 20px Lucide icon in `--muted`; trailing action (show password, scan) is a 44px icon button.
- Placeholder in `--placeholder`. Search placeholders start with "Search" and name the fields ("Search name, phone or Patient ID"); patients are searched by name, phone or Patient ID (plan 17).
- **Search size** (`size="search"`, used only by `SearchField`, plan 36): 48px high, 15px text (Devanagari 16px; 16px on web so iOS Safari doesn't zoom).
