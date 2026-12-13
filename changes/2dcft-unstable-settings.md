# settings that went unstable or froze the page no longer survive a reload

### Forte (patch)
- When an instrument's engine fails (a NaN or an error), the page now starts a fresh engine at the same settings, so nothing that went bad in the old one lingers, and it stops keeping those settings: a reload starts from the defaults. The warning has a Default settings button.
- If the page ever freezes right after a change, the next load starts from the defaults (and says so) instead of freezing again.

### 2d CFTs (patch)
- Rotation at 100 % no longer freezes the page (its views summed a ring turning at exactly v, which never ends), so a reload with it saved works again.
- A flux with the ring turning near v (Rotation, or a spin slide, near 100 %) no longer goes numerically unstable: states with spin that lie under the twisted ground state are weighed from the lowest of them, and a strike too soft for that state leaves the ring in it, one line at the strike's loudness.
- A ring the model fails on is let go alone, and the others play on.
