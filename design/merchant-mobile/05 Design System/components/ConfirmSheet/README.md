# ConfirmSheet

The one way the app double-confirms a consequential action (approved 15 Nov 2026). A bottom sheet that says what will happen before it happens.

## Anatomy (top to bottom)
1. Grabber, then a `section` title phrased as a question that names the result: "Finish 14 and call 17?", "End the Morning session?", "Cancel token 19?".
2. Optional butter warning (Notice look), only when something deserves a second look: "No note for Ramesh", "This can't be undone". Bold consequence, one detail line.
3. Summary card on `tint-2`, no shadow: one row per thing that changes. Each row has a token stub or a status badge, a name, a caption, and the resulting status badge (from the status map, e.g. Done, Next, Not seen, Cancelled).
4. Buttons, stacked full width: the action (`primary`, or `rose` destructive when it ends, cancels or can't be undone) with its icon and a label that repeats the result ("Done and Call 17", "End Session"); then a `tonal` way out ("Not Yet", "Keep Session Open", "Keep Booking"). The way out may become a fix ("Add a Note") when the warning names something missing.

## Behaviour
- Opens over the screen with the standard scrim; tapping outside, swiping down or the tonal button closes it and changes nothing.
- Enters 200ms ease-out, exits 150ms; no bounce. Reduce motion: fade only.
- The action button ignores taps until the sheet has finished entering, so a fast double tap on the trigger can't confirm.
- The action button shows a spinner and is disabled until the server answers. On an error the sheet stays open with an error Notice.

## Where it is used
- Finishing a visit, for every role (plan 19): Checkout on Today's card and the Session Board, Done on the board's doctor view (was My Queue), and Call Next when someone is with the doctor (08d with a note, 08e without). Call Next with nobody to finish calls straight away. Checkout and Done show one row ("Finish 14?", Done); only the doctor (My Queue) sees the note line and the no-note warning.
- Later, in their own plans: End Session, Cancel booking, Reschedule and similar (examples in this folder).

Not for actions repeated all day that are easy to undo (Check In, Pause, Resume): those get press feedback only.
