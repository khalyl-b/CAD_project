# Day 2 database

## Relationships

```text
User 1 ───── many Projects
Project 1 ── many ModelFiles
```

The first release allows only one uploaded model per project through the application. The table remains ready for later model versions.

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
created_at
updated_at
```

`owner_id` links each project to its user. Deleting a user deletes that user's projects.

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

The API response excludes `storage_filename` and `file_path` because they are internal server details.

## Migration chain

```text
20260806_0001  users
       ↓
20260806_0002  projects and model_files
```
