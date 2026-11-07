# QueueRow

One patient in a queue: token stub, name, meta and a status badge or inline action.

## Use
- White row, `--shadow-card`, radius `r-xl`. Name never wraps (ellipsis).
- Right side: a status badge, or an orange-outline small button (Check In, Call Next) when the action belongs to that row.
- Order is the call order: priority patients first, then by token.
