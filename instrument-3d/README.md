# Violin Prince — Interactive 3D Violin

This folder contains the production-site route for the interactive acoustic violin model lab.

## Required model asset

Place the artist-approved GLB at:

`assets/rigged_violin.glb`

The exact original file recovered for this release is 9,897,744 bytes. Its SHA-256 checksum is:

`c68c5b96ca8d1f85022547dbe4aafca9f54e1365be10e494240c90e022ba9d63`

The page requests this same-origin asset automatically. It does not depend on visitors selecting a file or using a third-party model download. The GLB is not included in this source commit because the supplied model file must be added as a binary asset separately.

## Approved component review

When the creator's completed review is available, export it from the viewer's **Creator review · component identities** panel and add the JSON file at:

`assets/creator-review.json`

The production viewer checks this same-origin file after building the model's 17 candidate groups and validates its schema and model identity. Export the review after using **Apply approved names** if the renamed labels should be displayed to visitors. Confirmed identities and approved names are applied; “Needs regrouping” entries are preserved as review notes and remain marked provisional. They do not change the underlying topology-island assignments. Actual geometry regrouping must be implemented in the component assignment map after the creator's exact corrections are known.

A GitHub Actions release gate validates the original GLB checksum, GLB v2 structure, two-mesh triangle signature, and all 17 creator-review entries. It fails closed when either required asset is absent, when the review was exported before **Apply approved names**, or while any component remains pending or flagged for regrouping. Run the same check locally with:

`python scripts/validate_instrument_3d_release.py`

The review file is optional while the asset is pending for local development; without it, the viewer keeps the provisional labels and browser-local review behavior. Do not replace the JSON with a manually recreated summary, because the viewer validates the review IDs and schema.

## Source and attribution

Model: **Rigged Violin** by AGUNG.IHACKSTUFF  
Sketchfab source: https://sketchfab.com/3d-models/rigged-violin-5861a7409a354c5abb3def9e94101385  
License: Creative Commons Attribution (CC BY), as recorded in the prototype audit.

Keep the creator credit and source link visible in the viewer. Confirm the downloaded asset's exact licence terms before publishing the model file.

## Viewer

The viewer is based on the isolated Three.js prototype from PR #150. It supports orbit/zoom, 17 topology-derived candidate groups, component labels, comparison, focus/restore, exploded views, independent part motion paths, labels and per-component timing. Creator-approved identities must be imported from the review JSON before final release if the review was completed in another browser session.

The original homepage Instrument chapter remains intact; it now links to this dedicated route.
