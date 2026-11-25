# AppHeader

Three header patterns: auth/onboarding, tab screens and inner screens. The brand is the Clinic Console mark (transparent, no tile) and the script name image; there is no STAFF pill (25 Nov).

## Patterns
- **Auth / onboarding**: back circle, 36px mark and the name, 文A EN ⌄ language pill. Join and Register entry screens use the hero layout (back and language only, then a centred 72px mark, the name and a centred title). "Contact us" sits at the very bottom of these screens.
- **Tab screens** (Today, Patients, Staff, Bookings, Schedule): mark, name + hospital name, avatar; then a `page-title` with the date or a count on the right (`caption`, muted, one line). Built only through `TabHeader` (plan 36).
- **Inner screens**: back circle, mark, name + hospital name, avatar; then the `inner-title` on its own row. No language pill. Titles never wrap.
