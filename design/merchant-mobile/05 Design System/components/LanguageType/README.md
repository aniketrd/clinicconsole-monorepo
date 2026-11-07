# LanguageType

The same UI set in English, Hindi and Marathi, so you can see how each Devanagari type style matches its English counterpart.

## Rules
- **Font:** Noto Sans Devanagari, shipped in fonts/ as five static TTFs (400–800), the same files the app bundles. Use the same weights as English.
- **Size:** one step larger than English for every style up to 17px (16→17, 15→16, 13→14; token label 11→14). Never below 14px. Devanagari letters sit lower than Latin capitals, so the same pixel size looks smaller.
- **Line height:** at least 1.5×, never tighter (the font's glyphs reach 1.9em). Matras above the headline and conjuncts below the baseline need the room. The `hi-*` and `mr-*` styles in tokens.json carry the exact values.
- **Letter spacing:** always 0. Negative tracking breaks conjuncts and the shirorekha (headline). Devanagari has no uppercase, so the token label has no case or tracking change: "टोकन", "अभी" (Hindi NOW), "आता" (Marathi NOW).
- **Digits:** token numbers use Devanagari digits (१९). Times, dates, phone numbers, IDs and counts stay in Plus Jakarta Sans tabular 0–9 in every language.
- **Width:**
  - Hindi runs about 15% wider than English, and Marathi about 20%.
  - Titles never wrap; truncate them with an ellipsis.
  - Buttons and chips grow in width, never in height.
  - Test the longest Marathi string at 130% font scale.
- **Mixed text:** names, IDs and medical terms can stay in Latin script inside Devanagari text ("ID K7M2-X9QA"). Leave a normal space; don't switch fonts mid-word.
- **Marathi specifics:**
  - Uses the full stop "." where Hindi uses the danda "।".
  - Uses ळ, which Noto Sans Devanagari covers.
  - Verb endings differ ("बुक करा" vs Hindi "बुक करें"), so translate strings separately for each language. Don't reuse Hindi strings.
- **Switching language:** set `lang="hi"` or `lang="mr"` on the root. bundle.css then applies the Devanagari font, sizes and line heights everywhere.

The sample translations here are working copy and need review by a native speaker before release.
