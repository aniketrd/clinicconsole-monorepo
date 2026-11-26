# Clinic Console Staff: Setu Light design rules (summary)

The short version. The full spec is DESIGN.md in this folder.

## Colour
- **Background and text:** background #FFFAF4, text #2B1A10.
- **Peach (#FFB27A):** the one main button per screen, plus the NOW token. Nothing else.
- **Dark orange (#A8481A):** selected borders, links, accents.
- **Beige (#F3ECE5):** secondary buttons (never white).
- **Status colours:**
  - mint = done / live / available / confirmed / active
  - butter = waiting / paused / warning / invited / due
  - neutral = upcoming / booked / not arrived
  - rose = cancelled / full / priority / destructive
- **Notices:** butter for warnings, mint for success, beige for information.
- **Unselected radio ring and switch track:** #968676 (3.5:1).

## Buttons
- **One peach main button per screen.** On inner screens it's pinned in a bottom bar above the tabs.
- **Secondary:** beige. **Destructive:** light rose. **Add actions:** white with a 1.5px dark-orange border and dark-orange text.
- **Edit screens:** Save + Discard. "Cancel" is only for cancelling bookings and sessions.
- **Selected chips, switches and date choices:** white (or light peach) with a dark-orange border.

## Text and wording
- **Casing:** titles and buttons in Title Case. Section labels, field labels, toggle labels, helper text and links in sentence case.
- **Fonts:** Plus Jakarta Sans for English, Noto Sans Devanagari for Hindi and Marathi.
  - Bundle both as font files (`expo-font`). Never rely on the phone's system Devanagari font.
  - Both are SIL Open Font License.
- **Words:** "Booking" (not appointment), "Check In", "Walk In", "Now serving", "Checkout".
- **Times and dates:** 24h times, dates like "Fri, 6 Nov". Each weekday shown once in date chips.

## Hindi and Marathi typography
- **Switching:** `lang="hi"` / `lang="mr"` on the root switches every style to its Devanagari twin.
- **Font:** Noto Sans Devanagari, five static weights (400–800, the TTFs in `04 Design System/fonts/`), at the same weights as English.
- **Size:** text up to 17px goes one step larger than English (button 17, row-title 17, body 16, label 16, caption 14, badge 14, token label 14). Never below 14px.
- **Line height:** at least 1.5× everywhere (page-title 26/40, inner-title 20/30, section 17/26, body 16/24, caption 14/21). The font's glyphs reach 1.9em; tighter clips on Android.
- **No letter spacing and no case changes.** Token labels: टोकन. NOW: अभी (Hindi), आता (Marathi).
- **Digits:** Token numbers use Devanagari digits (१९) in Hindi and Marathi; times, dates, phones, IDs and counts stay Latin 0–9 in every language. Format Marathi and Hindi dates with `-u-nu-latn`.
- **Width:** Hindi runs about 15% wider than English and Marathi about 20%. Titles truncate. Buttons grow wider, not taller.
- **Optical centring:** Devanagari button labels get 3px extra top padding.
- **Strings:** separate Hindi and Marathi string files. Native speakers should review them.

## Components
- **Tokens:** plain numbers in a notched peach ticket stub (TOKEN / NOW / NOW SERVING). Never use "#". Devanagari digits in Hindi and Marathi.
- **Patient icons:** man sky, woman rose, child butter, senior lilac.
- **Doctor icons:** specialty tiles: General Medicine sky stethoscope, Pediatrics rose baby, Orthopedics butter bone.
- **Session icons:** Morning butter sun, Afternoon peach sunset, Evening lilac moon.
- **Session cards:** 6px status-coloured edges on both sides, with the stronger card shadow.
- **Inputs:** white on the page. Beige when inside a white card.
- **Selectable lists:** radio cards, with a dark-orange border and light peach fill when selected.

## Layout
- **Sign-in and onboarding screens:** compact header (back, logo, Clinic Console STAFF, EN). "Contact us" at the very bottom.
- **Tab screens:** app header, a large title with the date or count on the right, and a round + button for creating things.
- **Inner screens:** back button, hospital name above the title, avatar. No language pill.
- **Tabs:**
  - owner/admin: Today, Bookings, Staff, Patients
  - staff: Today, Bookings, Patients
  - doctor: Today (opens on Mine), Schedule, Patients

## Motion
- **Press feedback:** shrink to 97% on press (98% for cards). No animation on tab switches.
- **Splash:** logo visible from the first frame. The background beats twice, then rests. Reduce motion = no movement.
- **TV:** a one-time highlight when the NOW token changes.
- **Springs (React Native):**
  - press release: 439/42
  - toggles: 632/50
  - sheets: 439/34
  - queue reorder: 322/36

## Build notes
- **Safe area:** the pinned bar and round + button sit above the tab bar plus the home-indicator space.
- **Touch areas:** at least 44pt.
- **Android:** no frosted blur; use a solid background.
