# the 2d CFTs' controls by their physics, and the Ring view

### Forte (minor)
- **A slider that picks one of a few values clicks into each, on a scale that marks them** (`stops: true` on a
  parameter, or `stops(P)` for the values the other settings allow, shared/shell.js): its cap snaps to a stop,
  the arrow keys move a stop at a time, and a value between stops shows at the nearest. A slider made of a
  dropdown (`slider: true`) marks its options the same way.

### 2d CFTs (minor)
- **The controls in four groups, one part of the physics each:** The theory (with the Mass, since off
  criticality is another theory), The ring (flux, rotation, Ring temperature, cooling), The key (the probe and
  its operator or boundary state, probe time, strike energy, heater, damper, what a slide moves) and The pickups.
- **The Ring view:** the last key's ring from above, coloured by its temperature, with the strike point, the two
  pickups (drag the right one round, or tap the ring), a probe's energy running round it, arrows when it turns,
  the flux at its centre, a tick each correlation length under a mass, and its energy over the last ten seconds.
  Ring and Lines are the views that open first, and Perform's; Theory space waits in the Views bar.
- **Probe is a dropdown that offers what the theory has:** the modulus on the circle and the orbifold (∂X∂̄X)
  and on T, O and I (Σ JᵃJ̄ᵃ), a quench everywhere but T, O and I, and Heat alone under a mass. The lightest
  operator and any primary are one entry, "A primary".
- **Named primary:** the theory's primaries by name where they have one (σ and ε on the Ising model, the
  three-state Potts model's with its W currents, σ and τ on the orbifold, J⁺ at R = 1), each with its weights,
  starting with the lightest, which follows the radius.
- **Discrete sliders stop where the theory lets them:** Primary at the theory's own count, m on its series
  (the E series only at 11, 12, 17, 18, 29 and 30), the coset's l under c = 3/2, a Cardy state on its Kac table
  or graph, each stop marked.
- **Choose in the views:** click a theory in Theory space to play it (a point on a line plays that radius), a
  cell of the Kac table to strike with its primary, or a state in States to strike with its family's primary.
- Ring temperature's hint says where it shows: T + T̄ in every theory, the circle's modulus and primaries; the
  README explains why T + T̄ sounds alike in every theory, warm or cold.
