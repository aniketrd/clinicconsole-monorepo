# Clinic Console Staff: combined design review (emil-design-eng + apple-design)

Both reviews covered all 35 approved screens. Neither changed any files. Each item below says which review raised it: E = emil-design-eng, A = apple-design, E+A = both.

## 1. Must fix: bugs (both reviews agree)

| # | Screen(s) | Problem | Fix | Source |
|---|---|---|---|---|
| 1 | 01a, 01b Splash | The phone's "Reduce motion" setting makes the splash completely blank. A global rule in the shared styles cancels the splash's fallback fade, so everything stays at opacity 0. | Make the resting state visible and only animate from 0 when motion is allowed. With reduced motion, show a still logo plus a still ECG line. | E+A |
| 2 | 04b, 27 | The PIN code field uses a "#" icon. | Use a map-pin or mailbox icon instead. | E |
| 3 | 04c | "Add Team Member" is a beige button. | Use the add style: white, dark-orange 1.5px border, dark-orange text. | E |
| 4 | 06, 07, 08 | The shared secondary-button style is still white, so Checkout (06, 07) and Not Here (08) are white. | Make the shared secondary style beige #F3ECE5. | E |
| 5 | 04d | The Staff role badge is lilac, the Admin colour. | Mint, matching 02b, 23 and 24. | E+A |
| 6 | 06 | Tokens show as "07" and "08". | "7" and "8", matching the TV (09). | E+A |
| 7 | 01a | The glow jumps from opacity 1 to 0.5 at 700ms, so it flickers before the first beat. | Start the beat keyframe where the fade-in ends. | E |

## 2. Consistency drift: clear fixes that follow your existing rules

| # | Screen(s) | Problem | Fix | Source |
|---|---|---|---|---|
| 8 | 06, 07, 08 | Session cards use the flat shadow, while their own queue rows (and the same cards on 09) are lifted. | Give session cards the stronger card shadow (--shadow-card). | E+A |
| 9 | Most screens | No press effect on round and icon buttons, the language pill, the avatar, date and day chips, tappable cards, the Account rows or tab icons. | Shrink to 97% on press (98% for full-width cards), with an instant press-in and a quick spring back on release. | E+A |
| 10 | 06, 07, 08 | "Check-in", "Check In" and "Checked In" all appear on the same screens. "Now seeing" on 08 vs "Now serving" elsewhere. | Use **Check In** and **Now serving** everywhere. | E+A |
| 11 | 12, 22 / 21 | Date chips read "Mon / 9 Nov / Mon"; day pills read "M / Mon". | Show the weekday once: "Mon / 9 Nov", and "Mon". | E+A |
| 12 | 06 | Patient names wrap onto two lines inside the session card ("Ramesh / Patil"). | Tighter card padding and compact in-row buttons, so names stay on one line. | E+A |
| 13 | 15, 17, 25 / 22 | Toggle labels in Title Case ("Notify Patient", "Make Owner"). The link "Show All 12" is Title Case. | Sentence case: "Notify patient", "Make owner", "Show all 12". | E |
| 14 | 22 | "Change" and "Edit" are both used for the same small button. | "Change" on both. | E |
| 15 | 08 vs 20 | The Morning session icon is a blue tile on 08 and a yellow tile on 20. | Yellow sun / peach sunset / purple moon everywhere. | E+A |
| 16 | 19 | The patient's main "Book" button sits inside the profile card, not in the bottom bar. | Move it to the pinned bottom bar, like other inner screens. | A |
| 17 | 03a vs 03b | 03b has no line under the title (you asked for it to be removed), so the steps jump up between the two screens. | Either keep it as is, or also remove the line on 03a so the two match. **Your call.** | E+A |
| 18 | 04d | The success tick, the "Setup Completed" badge and the "Hospital Registered" title all say the same thing. | Drop the badge. | A |
| 19 | Shared styles | Four nearly identical light shadows, plus raw colour values for the session edges and the avatar. | One shared "resting" shadow, and named colour tokens. These are internal clean-ups with no visible change. | E+A |
| 20 | Sample data | Vikas Deshmukh is 32 on 06, 07 and 08 but 62 on 11. Fatima Begum (token 17, priority) is missing from 07's queue. | Use one consistent set of sample data. | E |

## 3. Needs your decision: these go against choices you approved

| # | Screen(s) | What a review suggested | Your earlier choice | My recommendation |
|---|---|---|---|---|
| 21 | 07, 08 | Walk-in / Check-in / Pause / Done buttons in status colours (blue, green, yellow) blur status and actions; make them beige. | You asked for "different color for quick action buttons" on 07. | **Keep yours.** Only fix the spelling (#10) and make 06 match 07. |
| 22 | 07 | Pin Call Next as the one main button in the bottom bar, like 08. | Call Next sits on the first queue row, with the 4 quick actions pinned. | Optional. It would make 07 and 08 match. |
| 23 | 06, 23, 27 | Selected chips should be white with an orange border, not peach, so peach only means "main action". | Peach selected chips have been used since 06. | **Keep peach.** It's applied consistently. |
| 24 | 10, 13, 19, 25b | The round peach call and share buttons compete with the main button; make them beige. | Approved as they are. | Optional, low priority. |
| 25 | Inner headers | Drop the EN▾ language pill from inner screens and keep it on Account and the sign-in screens. | It's on every header. | Optional. It would give long titles (27) more room. |
| 26 | 01a, 01b | Stop the full-screen glow and watermark after 2 beats, and end the splash as soon as the app is ready. | Continuous heartbeat. | **Do it.** It's calmer, and gentler for motion-sensitive users. |
| 27 | 09 TV | Bigger small text (TOKEN 18px, "Next in queue" 22px), a stronger Hindi line, add Marathi, and a one-time highlight when the token changes. | Approved without these. | **Do it.** The TV is read from across a room. |

## 4. When building in React Native (no change to the mockups needed)

- **Safe area:** the pinned bottom bar and the round + button must sit above the tab bar *plus* the phone's home-indicator space. Otherwise they overlap on newer phones.
- **Tap areas:** keep each control's look, but make its touch area at least 44pt (48dp on Android). This matters most for the language switch on 02 (only 30px tall now), the show-password eye, the remove ✕, text links, whole toggle rows, chips, and the Call Next / Check In buttons.
- **Hindi and Marathi:** these scripts need about 1.5× line height and a slightly larger size to look as big as English. Test at 130% system font size.
- **Android blur:** skip the frosted blur on Android and use a solid background instead.
- **Splash hand-off:** the first frame should look exactly like the native splash, so the logo doesn't blink on launch.
- **Spring settings:**
  - press release: stiffness 439, damping 42
  - toggles: stiffness 632, damping 50
  - sheets: stiffness 439, damping 34
  - queue re-ordering: stiffness 322, damping 36
- **Accessibility:** the unselected radio ring and the switch's off-track are too light (1.56:1 contrast). Darken them to at least 3:1. Use a separate focus ring from the selected border, for switch-control and Android TV users.
