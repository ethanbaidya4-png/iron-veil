# Third-party character asset credits

Mission 01 uses the following rigged GLB characters:

- **Infantry Soldier** — model by **vinish.dev**. Source: https://vinish.dev/free-3d-models/soldiers
- **Combat Medic** — model by **vinish.dev**. Source: https://vinish.dev/free-3d-models/soldiers
- **Male Soldier 01 (Rook candidate)** — model from **models.codelove.in**. Source: https://models.codelove.in/models/military-male-01/
  The publisher lists this GLB under the MIT License, with the license embedded in the model file.
- **Male Idle Neutral 01, Male Walk Neutral 01 and Male Run Neutral 01** — skeleton-only motion clips from **models.codelove.in**. Source: https://models.codelove.in/animations/
  These clips are licensed with the Male Soldier 01 asset and are designed for its matching Biped skeleton.

The publisher lists both models under **Creative Commons Attribution 4.0 International (CC BY 4.0)**:
https://creativecommons.org/licenses/by/4.0/

Required attribution:
"Infantry Soldier and Combat Medic 3D models by vinish.dev, licensed under CC BY 4.0."

The publisher page identifies the models as rigged GLB files with a shared 17-bone humanoid skeleton and Idle, Walk and Run clips. The game's loader prefers local copies in this folder, then falls back to the publisher's public host if local files are not present.

Use `npm run assets:vendor` to fetch and validate the binary assets into this directory. The repository workflow also vendors the files to the milestone branch and commits them. Retain this attribution with any distribution, and check the live publisher page and license again before a production release.
