// 2dcft-tour.js — the guided tour of the 2d CFTs' physics (shared/tour.js)
import { tour, note, chord, run } from '../../shared/tour.js';

export const TOUR = tour('2dcft', [
  {
    title: 'A ring of a field theory',
    views: ['Lines', 'Spectrum'],
    play: [run('C4 E4 G4 C5', { step: 0.6, dur: 0.5, vel: 0.25 }), chord('C3 G3 E4', { at: 3, dur: 3, vel: 0.7 })],
    text: `Every key is a small ring made of one **two-dimensional conformal field theory**, a theory with no scale of its own. Put on a ring, its states have energies set by the ring’s size alone, each **Δ** times one quantum, and the ring is sized so that its lightest state is the key’s note.

A strike heats the ring. What you hear is its energy spectrum: a line at each state’s energy, as loud as the energy those states hold. Struck softly, only the lightest states are filled, and the note is plain. Struck harder, the chord comes in loud, with heavier states.`,
  },
  {
    title: 'Hotter is brighter, and cools from the top',
    views: ['Lines', 'States', 'Spectrogram'],
    set: { cooling: 2.5 },
    play: [note('A3', { dur: 1.8, vel: 0.15 }), note('A3', { at: 2, dur: 1.8, vel: 0.4 }), note('A3', { at: 4, dur: 1.8, vel: 0.7 }), note('A3', { at: 6, dur: 7, vel: 1 })],
    text: `A strike leaves **energy**, the hardest one’s times the velocity squared. The ring shares it out as heat: it settles at the **temperature** whose mean energy that is, and every state is filled by its Boltzmann factor e^(−Δ/kT). In States each dot is a state, its energy up and its spin across, lit as it fills. A soft strike lights the bottom; a hard one climbs the ladder, and the note grows bright and then melts into the crowd of lines.

Held, the ring gives its heat away, its energy falling as e^(−t/τ), and stays in equilibrium as it cools. A heavy state’s share falls faster than a light one’s: when the ring is cold a line’s power goes as the energy to the power **Δ/Δ_gap**. So the last note thins from the top down, and ends on its lightest line alone.`,
  },
  {
    title: 'The radius',
    views: ['Spectral flow', 'String'],
    preset: 'Self-dual point: SU(2) × SU(2)',
    set: { cooling: 8 },
    play: [note('A2', { dur: 9, vel: 0.8 }), { at: 1, set: { radius: 1.6 } }, { at: 2.5, set: { radius: 2.6 } }, { at: 4, set: { radius: 4 } }, { at: 5.5, set: { radius: 6 } }, { at: 7.5, set: { radius: 1 } }],
    text: `The free boson on a circle of radius **R** is a whole line of theories. Its states are a lattice of momenta and windings, h = (m/R + nR)²/4, each with a tower of oscillations. At R = 1, the self-dual point, every line is a harmonic of the note.

Away from it the lightest state is a unit of momentum: the momentum lines stay put at 1, 4, 9 × the note, a quantum rotor’s ladder, while the oscillations climb as 2R² and the windings as R⁴. Spectral flow draws every line against R, and String the ring on its circle. R and 1/R are the same theory, **T-duality** (momentum and winding change places), so the slider and the view go from R = 1 out.`,
  },
  {
    title: 'The whole catalog',
    views: ['Theory space', 'Lines'],
    play: [
      { at: 0, set: { theory: 'minimal', series: 'A', m: 3 } }, chord('C3 G3 E4', { at: 0.05, dur: 1.6, vel: 0.6 }),
      { at: 2, set: { theory: 'minimal', series: 'A', m: 4 } }, chord('C3 G3 E4', { at: 2.05, dur: 1.6, vel: 0.6 }),
      { at: 4, set: { theory: 'circle', radius: 1.414214 } }, chord('C3 G3 E4', { at: 4.05, dur: 1.6, vel: 0.6 }),
      { at: 6, set: { theory: 'orbifold', radius: 1.414214 } }, chord('C3 G3 E4', { at: 6.05, dur: 1.6, vel: 0.6 }),
      { at: 8, set: { theory: 'isolated', isolated: 'icosahedral' } }, chord('C3 G3 E4', { at: 8.05, dur: 1.6, vel: 0.6 }),
      { at: 10, set: { theory: 'parafermions', k: 5 } }, chord('C3 G3 E4', { at: 10.05, dur: 1.6, vel: 0.6 }),
      { at: 12, set: { theory: 'tt' } }, chord('C3 G3 E4', { at: 12.05, dur: 1.6, vel: 0.6 }),
    ],
    text: `The **Family** list holds every unitary theory with **c < 1**, the minimal models, and every one with **c = 1** (Eberhardt and Levine proved in 2026 that there are no others): the circle line, the **orbifold** line (the boson with X and −X made one point), which meets it at the Kosterlitz–Thouless point, and three isolated theories. Past c = 1 nothing is classified, and it holds the theories known up to 3/2.

The chord plays the Ising and tricritical Ising models, a Dirac fermion, two Ising models, SU(2)₁ divided by the icosahedron’s rotations, the ℤ₅ parafermions (c = 8/7, the lowest known above 1) and two tricritical Ising models. Theory space draws each family’s map.`,
  },
  {
    title: 'Spin: two pickups and a turning ring',
    views: ['Ring', 'States'],
    set: { pickup: 45, cooling: 8 },
    play: [note('A2', { dur: 10, vel: 0.9 }), { at: 2, set: { rotation: 0.6 } }, { at: 5, set: { rotation: -0.6 } }, { at: 8, set: { rotation: 0 } }],
    text: `A state has a **spin** too, its momentum round the ring, h − h̄. Two pickups a quarter of the way round from each other hear a state of spin s turned by s × 90° from one to the other: spinless lines sit in the middle, spinning ones spread between your ears (best on headphones). In Lines and States the colour is that turn: mint in phase, orange one way, blue the other. Ring draws the two pickups: drag one round, or tap the ring where it should go, and the other follows as its mirror image.

Then the ring **turns**, one way and the other. Its heat goes preferentially into states that spin with it: the left and right movers are at different temperatures. Together the pickups and the rotation are the two halves of the torus’s τ₁, as the temperature and time are of τ₂.`,
  },
  {
    title: 'Striking with an operator',
    views: ['Lines', 'Spectrum'],
    set: { probe: 'energy', pickup: 90, cooling: 2.5 },
    play: [
      note('A3', { dur: 1.8, vel: 0.7 }),
      { at: 2, set: { probe: 'lightest', radius: 1, pickup: 15 } }, note('A3', { at: 2.05, dur: 1.8, vel: 0.7 }),
      { at: 4, set: { theory: 'orbifold', radius: 1.414214, pulse: 0.015 } }, note('A3', { at: 4.05, dur: 2.5, vel: 0.7 }),
    ],
    text: `Heat is one way to strike the ring. The other is a **local operator**, struck in at one point for a moment: you hear the states it makes. The **energy density** T + T̄ makes the Virasoro modes, lines at 2, 3, 4 … × the note with weights (k³ − k)/12, the note itself a missing fundamental. It is the same operator in every theory, c apart, so it sounds alike in all of them. A struck ring rings as a drum does: with the **Pickups** at 90° its odd lines have their nodes there, and you hear only the even ones.

The **lightest operator** makes its own family, lines at Δ + 1, Δ + 2 … with weights (2Δ)ₙ/n!, its dimension Δ on the note. At R = 1 it has Δ = ½, and the family is the odd harmonics; in two Ising models it is the twist field, Δ = ⅛, whose next lines are 9 and 17 × the note. **Probe time** is how long the operator acts: shorter reaches higher lines.`,
  },
  {
    title: 'A warm ring, probed',
    views: ['Lines', 'States'],
    set: { probe: 'lightest', radius: 3, cooling: 2.5 },
    play: [
      note('A3', { dur: 1.8, vel: 0.7 }),
      { at: 2, set: { ringTemp: 1 } }, note('A3', { at: 2.05, dur: 1.8, vel: 0.7 }),
      { at: 4, set: { ringTemp: 3.5 } }, note('A3', { at: 4.05, dur: 1.8, vel: 0.7 }),
      { at: 6, set: { probe: 'energy', theory: 'fermions', fermion: 'ising', ringTemp: 0, pickup: 0, ear: 'eps' } }, note('A3', { at: 6.05, dur: 1.8, vel: 0.7 }),
      { at: 8, set: { ringTemp: 0.2 } }, note('A3', { at: 8.05, dur: 2.5, vel: 0.7 }),
    ],
    text: `Now warm the ring first, with **Ring temperature**, and strike the operator into it. A warm ring is already in many states, and the operator moves each to its neighbours, taking energy or giving it back: you hear the ring’s **thermal spectral function**. At R = 3 the lightest operator is a unit of momentum, e^(iX/R), on a quantum rotor: it moves the rotor from m to m + 1, a line at (2m + 1) × the note. Cold, you hear the note alone; warmer, the odd harmonics come in.

The pickups can also read an operator of their own (**Pickups’ operator**) and hear only what it shares with the strike. Last, T + T̄ strikes the Ising model and the pickups read the energy operator ε, which only the σ states hold: silent on the cold ring, it sounds once warmed. **Pickups read** takes a descendant instead, ∂O in one ear and ∂̄O in the other: a spinning operator’s left movers and its right movers.`,
  },
  {
    title: 'Let go from a boundary state',
    views: ['Lines', 'States'],
    set: { probe: 'quench', radius: 2, energy: 4, cooling: 2.5 },
    play: [
      note('A3', { dur: 2.5, vel: 0.8 }),
      { at: 3, set: { theory: 'orbifold', radius: 3 } }, note('A3', { at: 3.05, dur: 2.5, vel: 0.8 }),
    ],
    text: `The last Probe is a **quench**: the ring is held in a **boundary state**, the same boundary condition all round it, and let go. You hear the states that boundary state holds, only spinless ones, each as loud as the energy it holds; the strike’s energy sets how smoothed the state is, as it sets heat’s temperature.

On the circle it is a brane at a point: the momentum ladder, 1, 4, 9 … × the note, each with paired oscillations 4R² × the note apart (here 16). On the orbifold a brane at one end of the segment adds the twisted states. In States only the spinless column lights. Cardy’s condition fixes the weights: seen the other way round, the same amplitude counts the open strings on a strip.`,
  },
]);
