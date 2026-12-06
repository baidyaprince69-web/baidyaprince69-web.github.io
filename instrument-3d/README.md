# Violin Prince — Interactive 3D Violin

This folder contains the production-site route for the interactive acoustic violin model lab.

## Required model asset

Place the artist-approved GLB at:

`assets/rigged_violin.glb`

The page requests this same-origin asset automatically. It does not depend on visitors selecting a file or using a third-party model download. The GLB is not included in this source commit because the supplied model file must be added as a binary asset separately.

## Source and attribution

Model: **Rigged Violin** by AGUNG.IHACKSTUFF  
Sketchfab source: https://sketchfab.com/3d-models/rigged-violin-5861a7409a354c5abb3def9e94101385  
License: Creative Commons Attribution (CC BY), as recorded in the prototype audit.

Keep the creator credit and source link visible in the viewer. Confirm the downloaded asset's exact licence terms before publishing the model file.

## Viewer

The viewer is based on the isolated Three.js prototype from PR #150. It supports orbit/zoom, 17 topology-derived candidate groups, component labels, comparison, focus/restore, exploded views, independent part motion paths, labels and per-component timing. Creator-approved identities must be imported from the review JSON before final release if the review was completed in another browser session.

The original homepage Instrument chapter remains intact; it now links to this dedicated route.
