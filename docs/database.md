# Production database

## Relationships

```text
User 1 ───── many Projects
User 1 ───── many authored Issues
User 1 ───── many created ShareLinks
Project 1 ── many ModelFiles
Project 1 ── many Issues
Project 1 ── many ShareLinks
Project 1 ── zero or one DesignDocument
ModelFile 1 ─ many Issues
```

## `users`

```text
id
email
display_name
password_hash
created_at
```

## `projects`

```text
id
owner_id
name
description
model_unit
unit_scale_to_metres
created_at
updated_at
```

Allowed model units:

```text
millimetres  0.001
centimetres  0.01
metres       1.0
inches       0.0254
```

## `model_files`

```text
id
project_id
original_filename
storage_filename
file_path
mime_type
file_size_bytes
version_number
uploaded_at
```

## `issues`

```text
id
project_id
model_file_id
author_id
title
description
status
priority
component_path
component_name
position_x
position_y
position_z
normal_x
normal_y
normal_z
camera_position
camera_target
created_at
updated_at
resolved_at
```

The essential issue position uses separate numeric columns. Camera position and target use PostgreSQL JSONB in production.


## `design_documents`

```text
id
project_id
document
revision
created_at
updated_at
```

`document` stores the editable solid-design graph as JSONB in PostgreSQL. A project has at most one current editable document. `revision` increments on each save and is checked before updates so an older browser tab cannot silently overwrite a newer save.

## `share_links`

```text
id
project_id
token_hash
created_by
expires_at
revoked_at
created_at
```

`token_hash` is a unique SHA-256 hash. The raw token is returned only when the link is created and is never written to the database.

A link is active when:

```text
revoked_at is empty
and
expires_at is empty or later than the current time
```

Revocation records a time rather than deleting the row. This preserves an audit trail without allowing the link to be used again.

## Migration chain

```text
20260806_0001  users
       ↓
20260806_0002  projects and model_files
       ↓
20260806_0003  issues
       ↓
20260806_0004  project measurement units
       ↓
20260806_0005  share_links
       ↓
20260807_0006  design_documents
```
