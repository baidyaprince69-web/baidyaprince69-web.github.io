# Violin Prince — Interactive 3D Violin

This folder contains the production-site route for the interactive acoustic violin model viewer.

## Published model asset

The viewer automatically loads the creator-supplied model from:

`assets/rigged_violin.glb`

The exact original file is 9,897,744 bytes. Its SHA-256 checksum is:

`c68c5b96ca8d1f85022547dbe4aafca9f54e1365be10e494240c90e022ba9d63`

The model is stored in this repository and served from the same origin. Visitors do not need to select a file or download it from a third-party site.

## Creator-approved component review

The published creator review is stored at:

`assets/creator-review.json`

It contains 17 component decisions. All 17 are marked `confirmed`, and `appliedNames` is `true`. The viewer loads this same-origin file after creating the 17 candidate groups and validates its schema and model identity before applying approved labels.

The review confirms the creator's visible component identity decisions. It does not change the underlying topology-island assignments. Any future geometry regrouping must be implemented explicitly in the component assignment map after exact corrections are established.

A GitHub Actions release gate validates the original GLB checksum, GLB v2 structure, two-mesh triangle signature, and all 17 creator-review entries. It fails closed when either required asset is absent, when the review was exported before **Apply approved names**, or while any component remains pending or flagged for regrouping. Run the same check locally with:

`python scripts/validate_instrument_3d_release.py`

## Source and attribution

Model: **Rigged Violin** by AGUNG.IHACKSTUFF  
Sketchfab source: https://sketchfab.com/3d-models/rigged-violin-5861a7409a354c5abb3def9e94101385  
License shown on the source listing: **Creative Commons Attribution (CC BY)**.

Keep the creator name, model title, source link, and license information visible in the viewer. The page includes a model-credit section at the end of the study.

## Release validation status

The Instrument 3D release gate passed on pull request #40, commit `71b513826af6e6571a82334f2a33d4f4656fb104`:

https://github.com/baidyaprince69-web/baidyaprince69-web.github.io/actions/runs/47642544255

This automated check validates the model and creator-review assets. It is not a substitute for real-browser interaction checks or testing on the creator's low-powered Windows computer and a mobile browser. Those checks remain required before merge.

## Viewer

The viewer is based on the isolated Three.js prototype from PR #150. It supports orbit/zoom, 17 topology-derived candidate groups, component labels, comparison, focus/restore, exploded views, independent part motion paths, and per-component timing.

The original homepage Instrument chapter remains intact; it links to this dedicated route.
