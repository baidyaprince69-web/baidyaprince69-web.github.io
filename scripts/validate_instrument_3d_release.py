#!/usr/bin/env python3
"""Fail-closed release validation for the Violin Prince 3D instrument route."""

from __future__ import annotations

import hashlib
import json
import re
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSET_DIR = ROOT / "instrument-3d" / "assets"
GLB_PATH = ASSET_DIR / "rigged_violin.glb"
REVIEW_PATH = ASSET_DIR / "creator-review.json"
VIEWER_PATH = ROOT / "instrument-3d" / "viewer.js"

EXPECTED_SHA256 = "c68c5b96ca8d1f85022547dbe4aafca9f54e1365be10e494240c90e022ba9d63"
EXPECTED_MESH_TRIANGLES = [116821, 473]
EXPECTED_TOTAL_TRIANGLES = 117294
EXPECTED_REVIEW_SCHEMA = "violin-prince-creator-review"
EXPECTED_REVIEW_VERSION = 1
EXPECTED_MODEL_ID = "rigged-violin-static-reference-v1"
ALLOWED_RELEASE_STATUSES = {"confirmed", "rename"}


class ReleaseCheckError(Exception):
    pass


def require(condition: bool, message: str) -> None:
    if not condition:
        raise ReleaseCheckError(message)


def read_glb(path: Path) -> dict:
    require(path.is_file(), f"Missing required model: {path.relative_to(ROOT)}")
    raw = path.read_bytes()
    require(len(raw) >= 20, "The GLB is too small to be a valid binary glTF file.")
    magic, version, declared_length = struct.unpack_from("<4sII", raw, 0)
    require(magic == b"glTF", "The model does not have the GLB magic header.")
    require(version == 2, f"Expected GLB version 2, found {version}.")
    require(declared_length == len(raw), "The GLB header length does not match the file size.")

    actual_hash = hashlib.sha256(raw).hexdigest()
    require(
        actual_hash == EXPECTED_SHA256,
        "The uploaded GLB is not the inspected original model. "
        f"Expected SHA-256 {EXPECTED_SHA256}, found {actual_hash}.",
    )

    offset = 12
    json_chunk = None
    while offset < len(raw):
        require(offset + 8 <= len(raw), "The GLB contains a truncated chunk header.")
        chunk_length, chunk_type = struct.unpack_from("<II", raw, offset)
        offset += 8
        end = offset + chunk_length
        require(end <= len(raw), "The GLB contains a chunk extending past end of file.")
        if chunk_type == 0x4E4F534A:
            require(json_chunk is None, "The GLB contains more than one JSON chunk.")
            json_chunk = raw[offset:end]
        offset = end

    require(offset == len(raw), "The GLB chunk table does not end at the declared file length.")
    require(json_chunk is not None, "The GLB has no JSON scene chunk.")

    try:
        document = json.loads(json_chunk.decode("utf-8").rstrip(" \t\r\n\0"))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise ReleaseCheckError(f"The GLB JSON chunk is invalid: {exc}") from exc

    meshes = document.get("meshes", [])
    accessor_list = document.get("accessors", [])
    mesh_triangles = []

    for mesh_index, mesh in enumerate(meshes):
        count_for_mesh = 0
        for primitive in mesh.get("primitives", []):
            mode = primitive.get("mode", 4)
            require(mode == 4, f"Mesh {mesh_index} uses non-triangle primitive mode {mode}.")
            if "indices" in primitive:
                accessor_index = primitive["indices"]
            else:
                accessor_index = primitive.get("attributes", {}).get("POSITION")
            require(
                isinstance(accessor_index, int) and 0 <= accessor_index < len(accessor_list),
                f"Mesh {mesh_index} has an invalid index/position accessor.",
            )
            element_count = accessor_list[accessor_index].get("count", 0)
            require(
                isinstance(element_count, int) and element_count % 3 == 0,
                f"Mesh {mesh_index} has an invalid triangle element count.",
            )
            count_for_mesh += element_count // 3
        mesh_triangles.append(count_for_mesh)

    require(
        mesh_triangles == EXPECTED_MESH_TRIANGLES,
        "The model geometry signature changed. "
        f"Expected {EXPECTED_MESH_TRIANGLES}, found {mesh_triangles}.",
    )
    require(
        sum(mesh_triangles) == EXPECTED_TOTAL_TRIANGLES,
        f"Expected {EXPECTED_TOTAL_TRIANGLES} triangles, found {sum(mesh_triangles)}.",
    )
    require(not document.get("skins"), "This release expects the inspected rigid model, not a skinned model.")
    require(not document.get("animations"), "This release expects the inspected static model, not embedded animation clips.")

    print(f"PASS model: GLB v{version}, {len(raw):,} bytes, SHA-256 verified")
    print(f"PASS geometry: {mesh_triangles} triangles per mesh; {sum(mesh_triangles):,} total")
    return document


def read_expected_region_ids() -> list[str]:
    require(VIEWER_PATH.is_file(), f"Missing viewer source: {VIEWER_PATH.relative_to(ROOT)}")
    source = VIEWER_PATH.read_text(encoding="utf-8")
    match = re.search(r"const\s+candidateRegions\s*=\s*\[(.*?)\n\];", source, re.S)
    require(match is not None, "Could not read the viewer's candidateRegions definition.")
    ids = re.findall(r'\bid:\s*"([^"]+)"', match.group(1))
    require(len(ids) == 17, f"Expected 17 viewer component groups, found {len(ids)}.")
    require(len(ids) == len(set(ids)), "The viewer contains duplicate component group IDs.")
    return ids


def read_creator_review(expected_ids: list[str]) -> None:
    require(
        REVIEW_PATH.is_file(),
        "Missing required creator review: instrument-3d/assets/creator-review.json. "
        "Export the completed review from the viewer and upload it to this exact path.",
    )
    try:
        payload = json.loads(REVIEW_PATH.read_text(encoding="utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise ReleaseCheckError(f"The creator review JSON is invalid: {exc}") from exc

    require(payload.get("schema") == EXPECTED_REVIEW_SCHEMA, "The creator review schema is not compatible.")
    require(payload.get("version") == EXPECTED_REVIEW_VERSION, "The creator review version is not compatible.")
    require(payload.get("modelId") == EXPECTED_MODEL_ID, "The creator review belongs to a different model.")
    require(payload.get("appliedNames") is True, "Click 'Apply approved names' before exporting the review.")

    reviews = payload.get("reviews")
    require(isinstance(reviews, list), "The creator review must contain a reviews array.")
    by_id = {}
    for entry in reviews:
        require(isinstance(entry, dict), "A creator review entry is not an object.")
        region_id = entry.get("id")
        require(isinstance(region_id, str), "A creator review entry has no component ID.")
        require(region_id not in by_id, f"Duplicate creator review entry: {region_id}.")
        by_id[region_id] = entry

    require(
        set(by_id) == set(expected_ids),
        "The creator review must contain exactly the current 17 component IDs. "
        f"Missing: {sorted(set(expected_ids) - set(by_id))}; "
        f"unexpected: {sorted(set(by_id) - set(expected_ids))}.",
    )

    blocked = []
    for region_id in expected_ids:
        entry = by_id[region_id]
        status = entry.get("status")
        if status not in ALLOWED_RELEASE_STATUSES:
            blocked.append(f"{region_id}={status!r}")
            continue
        if status == "rename":
            candidate = str(entry.get("candidateLabel", "")).strip()
            approved = str(entry.get("approvedLabel", "")).strip()
            require(
                bool(approved) and approved != candidate,
                f"{region_id} is marked rename but has no distinct approvedLabel.",
            )

    require(
        not blocked,
        "Creator review is not release-ready. Every group must be confirmed or renamed. "
        "Pending decisions need review. 'Needs regrouping' notes do not alter geometry; "
        "implement the actual island reassignment in viewer.js before release. "
        "Blocked entries: " + ", ".join(blocked),
    )
    print("PASS creator review: 17 compatible, applied, release-ready component decisions")


def main() -> int:
    try:
        read_glb(GLB_PATH)
        expected_ids = read_expected_region_ids()
        read_creator_review(expected_ids)
    except ReleaseCheckError as exc:
        print(f"FAIL instrument 3D release gate: {exc}", file=sys.stderr)
        return 1

    print("PASS instrument 3D release gate: required model and creator review are ready.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
