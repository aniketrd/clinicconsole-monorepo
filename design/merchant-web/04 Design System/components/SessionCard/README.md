# SessionCard

A doctor's session at a glance: status edges on both sides, progress bar, three count tiles.

## Use
- 6px edge stripes left and right in the status edge colour: `--live-edge` live, `--paused-edge` paused, `--upcoming-edge` upcoming. `--shadow-card`.
- Header: specialty tile, doctor name, specialty, status badge. Meta line: time and chamber.
- Progress bar segments: Done `--live-edge`, Waiting `--paused-edge`, Booked `--booked-seg`, remaining capacity `--neutral`.
- Tiles: Done (mint), Waiting (butter), Booked/limit (tint).
