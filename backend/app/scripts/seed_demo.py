from __future__ import annotations

import argparse
import asyncio
import hashlib
import os
import secrets
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.orm import selectinload
from starlette.datastructures import Headers, UploadFile

from app.core.security import hash_password
from app.db.session import SessionLocal
from app.models.issue import Issue
from app.models.model_file import ModelFile
from app.models.project import Project
from app.models.share_link import ShareLink
from app.models.user import User
from app.services.model_storage import delete_stored_model, get_model_storage

DEMO_PROJECT_NAME = "PCB Enclosure Review"
DEMO_MODEL = Path(__file__).resolve().parents[1] / "assets" / "collabcad-enclosure.glb"

ISSUES = (
    {
        "title": "Connector clearance below design target",
        "description": "Increase the clearance around the USB connector by 2 mm.",
        "status": "open",
        "priority": "high",
        "component_path": "/world/USB_Connector[4]",
        "component_name": "USB Connector",
        "position": (1.15, -1.275, -0.20),
        "normal": (0.0, -1.0, 0.0),
        "camera_position": [4.2, 2.8, 6.1],
        "camera_target": [1.15, -1.1, -0.2],
    },
    {
        "title": "Fastener inaccessible during assembly",
        "description": "Move the fastener point clear of the enclosure lip.",
        "status": "in_review",
        "priority": "medium",
        "component_path": "/world/Enclosure_Lid[7]",
        "component_name": "Enclosure Lid",
        "position": (1.65, 1.05, 0.94),
        "normal": (0.0, 0.0, 1.0),
        "camera_position": [4.8, 4.0, 5.2],
        "camera_target": [0.8, 0.5, 0.4],
    },
    {
        "title": "Battery enclosure interferes with PCB support",
        "description": "The revised battery position clears the PCB support in this review.",
        "status": "resolved",
        "priority": "low",
        "component_path": "/world/Battery[6]",
        "component_name": "Battery",
        "position": (-0.65, 0.25, 0.375),
        "normal": (0.0, 0.0, 1.0),
        "camera_position": [-4.0, 3.0, 4.8],
        "camera_target": [-0.65, 0.25, 0.1],
    },
)


def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


async def store_demo_model() -> tuple[str, str, str, str, int]:
    if not DEMO_MODEL.is_file():
        raise FileNotFoundError(f"Bundled demo model is missing: {DEMO_MODEL}")

    with DEMO_MODEL.open("rb") as source:
        upload = UploadFile(
            file=source,
            filename="collabcad-enclosure.glb",
            headers=Headers({"content-type": "model/gltf-binary"}),
        )
        stored = await get_model_storage().save(upload)

    return (
        stored.original_filename,
        stored.storage_filename,
        stored.locator,
        stored.mime_type,
        stored.size_bytes,
    )


def seed_demo(
    *,
    email: str,
    password: str,
    display_name: str,
    share_token: str | None,
    reset: bool,
) -> tuple[str, str]:
    if len(password) < 12:
        raise ValueError("The demo password must contain at least 12 characters.")

    normalised_email = email.strip().lower()
    raw_share_token = share_token or secrets.token_urlsafe(32)

    with SessionLocal() as db:
        user = db.scalar(select(User).where(User.email == normalised_email))
        if user is None:
            user = User(
                email=normalised_email,
                display_name=display_name.strip() or "Demo Engineer",
                password_hash=hash_password(password),
            )
            db.add(user)
            db.flush()
        else:
            user.display_name = display_name.strip() or user.display_name
            user.password_hash = hash_password(password)

        project = db.scalar(
            select(Project)
            .options(
                selectinload(Project.model_files),
                selectinload(Project.issues),
                selectinload(Project.share_links),
            )
            .where(Project.owner_id == user.id, Project.name == DEMO_PROJECT_NAME)
        )

        if reset and project is not None:
            model_paths = [model.file_path for model in project.model_files]
            db.delete(project)
            db.flush()
            for path in model_paths:
                delete_stored_model(path)
            project = None

        if project is None:
            project = Project(
                owner_id=user.id,
                name=DEMO_PROJECT_NAME,
                description=(
                    "Review of a compact electronics enclosure with connector, battery and "
                    "assembly-clearance issues."
                ),
                model_unit="millimetres",
                unit_scale_to_metres=0.001,
            )
            db.add(project)
            db.flush()

        if not project.model_files:
            original_name, storage_name, locator, mime_type, size = asyncio.run(
                store_demo_model()
            )
            model = ModelFile(
                project_id=project.id,
                original_filename=original_name,
                storage_filename=storage_name,
                file_path=locator,
                mime_type=mime_type,
                file_size_bytes=size,
                version_number=1,
            )
            db.add(model)
            db.flush()
        else:
            model = project.model_files[-1]

        existing_titles = {issue.title for issue in project.issues}
        for definition in ISSUES:
            if definition["title"] in existing_titles:
                continue
            px, py, pz = definition["position"]
            nx, ny, nz = definition["normal"]
            issue = Issue(
                project_id=project.id,
                model_file_id=model.id,
                author_id=user.id,
                title=definition["title"],
                description=definition["description"],
                status=definition["status"],
                priority=definition["priority"],
                component_path=definition["component_path"],
                component_name=definition["component_name"],
                position_x=px,
                position_y=py,
                position_z=pz,
                normal_x=nx,
                normal_y=ny,
                normal_z=nz,
                camera_position=definition["camera_position"],
                camera_target=definition["camera_target"],
            )
            if issue.status == "resolved":
                from datetime import datetime, timezone

                issue.resolved_at = datetime.now(timezone.utc)
            db.add(issue)

        existing_share = db.scalar(
            select(ShareLink).where(ShareLink.token_hash == token_hash(raw_share_token))
        )
        if existing_share is None:
            db.add(
                ShareLink(
                    project_id=project.id,
                    token_hash=token_hash(raw_share_token),
                    created_by=user.id,
                )
            )

        db.commit()

    return normalised_email, raw_share_token


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Create or refresh the CollabCAD demo project.")
    parser.add_argument("--email", default="demo@collabcad.local")
    parser.add_argument("--password", default=os.environ.get("DEMO_PASSWORD"))
    parser.add_argument("--display-name", default="Demo Engineer")
    parser.add_argument(
        "--share-token",
        help="Optional stable token. Use at least 32 URL-safe characters.",
    )
    parser.add_argument(
        "--reset",
        action="store_true",
        help="Replace the existing demo project and its stored model.",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    if not args.password:
        raise SystemExit("Provide --password or set DEMO_PASSWORD")
    if args.share_token and len(args.share_token) < 32:
        raise SystemExit("--share-token must contain at least 32 characters")

    email, share_token = seed_demo(
        email=args.email,
        password=args.password,
        display_name=args.display_name,
        share_token=args.share_token,
        reset=args.reset,
    )
    print("Demo project is ready.")
    print(f"Login email: {email}")
    print("Login password: the value passed to --password")
    print(f"Share path: /shared/{share_token}")


if __name__ == "__main__":
    main()
