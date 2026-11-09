# DevanagariType

A specimen of Noto Sans Devanagari, the face for Hindi and Marathi: vowels, consonants, matras, common conjuncts, numbers and the five weights the app uses.

## Rules
- **Numbers:** token numbers use Devanagari digits (० १ २ … ९) in Noto Sans Devanagari 800 when the app is in Hindi or Marathi. Times, dates, phone numbers, IDs, counts and money use Plus Jakarta Sans tabular 0–9 (wrap them in `.num`) in every language. Noto's own Latin digits are shown for comparison and are not used.
- **Weights:** 400 body, 500 secondary, 600 labels and buttons, 700 titles, 800 the token number. Shipped as five static TTFs, one per weight, so every weight is real, not synthesised.
- **Letter spacing:** always 0, so conjuncts and the headline stay joined.
- **Marathi:** needs ळ, which this font covers; check it renders in any font you swap in.
- **Mixed text:** numbers and Latin IDs inside a Devanagari sentence keep a normal space either side.
