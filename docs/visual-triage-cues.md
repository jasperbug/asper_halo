# ASPER HALO Visual Triage Cues

These cues guide conservative visual-risk classification in the training demo.

## Suspicious Cues

- Low-profile circular or puck-like body.
- Green, dark, or polymer-like shell.
- Raised central plate, star-like top plate, or repeated studs.
- Radial ribs, molded side panels, or segmented rim details.
- Pin, loop, cord, wire-like, or handle-like attachments.
- Isolated studio render or clean catalog image of a suspicious object.

## Hard Cases

The model must not mark an object `CLEAR` only because it resembles:

- a cap or lid
- a container part
- a toy component
- a plastic hardware part
- a clean 3D render on a white background

## Safety Rule

When several suspicious cues appear in a clear image, output at least `SUSPECT`. Use `HIGH_RISK` when the visual pattern is strong. If image quality is poor, output `UNCERTAIN`.
