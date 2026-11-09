# TokenStub

The notched ticket that carries every queue token: plain numbers, never "#".

## Use
- `.tok` = light peach (`--tint`) stub with a 5px notch on each side, uppercase `TOKEN` micro label (`token-label`) over the number.
- `.tok.hot` (`--primary`) with label `NOW` marks the patient being served. Only the NOW stub is peach.
- Large versions: the token slip on Booked (64px number) and the waiting-room TV (`NOW SERVING`, 132px).
- Numbers are plain: 7, 14, 19. No leading zeros, no "#". In Hindi and Marathi they use Devanagari digits (७, १४, १९) in Noto Sans Devanagari 800, with the label टोकन / अभी / आता at 14/20.
