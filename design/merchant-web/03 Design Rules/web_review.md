# Web screens: consistency review and fixes (7 Nov 2026)

All 9 web screens were checked against each other, against the 39 mobile screens and against `DESIGN.md`. All 26 findings were fixed.

## A. Rules from DESIGN.md
1. Buttons and titles changed to Title Case.
2. Selected filter chips changed from filled peach to white with a strong border.
3. Add buttons changed from dashed to a solid strong border.
4. Removed a second (disabled) peach button from the Staff detail.
5. Raised all text to 13px minimum (token stub label stays 11px).
6. Sidebar active item changed from solid peach to the tab-bar tint.

## B. Matching mobile
7. Quick booking patients use the man / woman / child / elder icons.
8. TV clock set to 10:42 AM to match the morning session.
9. Doctor's first sidebar item renamed "My queue".
10. "Paused" on staff screens, "On break" on the TV, "Starts 11:00" everywhere.
11. Sidebar language switch uses the strong-border selected style.
12. Chamber workspace search moved onto the Next-in-line list.

## C. Layout
13. Avatar and hospital name shown once (sidebar only).
14. Top-bar subtitle only on Today and Chamber.
15. Heading sizes limited to 26 / 20 / 17.
16. Settings form fills the width.
17. Dates standardised to `Fri, 6 Nov`.
18. Removed the "Chamber" item from the admin sidebar.

## D. Sample data
19. Dr. Ananya Sharma appears under Staff → Pending.
20. One hospital name and ID everywhere: CareWell Health Centre, CW-PUN-8492.
21. Pediatrics queue holds children only.
22. Renamed look-alike names (patient Sunita Kulkarni → Shobha Kale, Amit Shinde → Anil Shinde, and others).
23. Visit reason matches between Chamber and Patients.

## E. Added
24. Mark priority, Pause session, Chamber board, Reschedule, Edit doctor profile, and the doctor's own Schedule view.
25. Today in हिंदी and Patients in मराठी.
26. Empty and error states: wrong password, expired invite, session full, no search results, TV offline.

## Still open
- Mobile screens and the Stitch images still use the earlier names and the older hospital name / ID.
- Hindi and Marathi wording needs a native-speaker review.
