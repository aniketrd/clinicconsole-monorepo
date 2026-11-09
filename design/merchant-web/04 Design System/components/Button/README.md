# Button

Full-width buttons with one peach primary per screen, beige secondary, rose destructive and an orange-outline add style.

## Use
- **Primary** (`.btn.btn-primary`, `--primary` fill, ink text): exactly one per screen. On inner screens it is pinned in the bottom dock.
- **Secondary** (`.btn.btn-tonal`, `--tonal` fill): every other action. Never white.
- **Destructive** (`.btn.btn-danger`, `--rose` fill, `--rose-ink` text): Cancel Booking, End Session, Delete Session, Deactivate, Revoke Invite.
- **Add** (white, 1.5px `--strong` border, `--strong` text): Add Someone on This Number, Add Session, Add Team Member.
- Labels are Title Case with a leading 18–20px Lucide icon. Edit screens pair **Save** with **Discard**; "Cancel" only means cancelling a booking or session.
- Height `--button-h` (52px) in docks, 56px on auth screens. Press: scale .97, 60ms in, 160ms `cubic-bezier(.23,1,.32,1)` out.
