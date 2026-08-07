# Design Mode V1

Design Mode adds a small solid modeller to CollabCAD. The editable source remains structured project data; GLB is produced only when the user downloads or publishes the design.

## Supported modelling operations

- Box
- Cylinder
- Sphere
- Exact dimensions
- Exact X/Y/Z position
- Exact X/Y/Z rotation in degrees
- Per-axis scale
- Rename and colour
- Duplicate and delete
- Show and hide
- Boolean union (Join)
- Boolean difference (Cut)
- Undo and redo

## Editable data model

A project design is stored as a versioned JSON document in PostgreSQL. Primitive nodes contain dimensions and transforms. Boolean nodes reference two existing nodes:

```json
{
  "schema_version": 1,
  "nodes": [
    {
      "id": "base",
      "node_type": "primitive",
      "primitive_type": "box",
      "parameters": { "width": 100, "height": 60, "depth": 30 }
    },
    {
      "id": "opening",
      "node_type": "primitive",
      "primitive_type": "cylinder",
      "parameters": { "radius": 5, "height": 40, "segments": 48 }
    },
    {
      "id": "result",
      "node_type": "boolean",
      "operation": "difference",
      "left_id": "base",
      "right_id": "opening"
    }
  ]
}
```

The full stored nodes also include names, colour, visibility and transform vectors.

Boolean source nodes are retained rather than destroyed. If the user changes the source box or cutter later, the result is rebuilt from those updated inputs.

## Saving

```text
GET /api/projects/{project_id}/design
PUT /api/projects/{project_id}/design
```

An unsaved design starts at revision `0`. Each successful save increments the revision. A save must provide the revision it was based on. If another tab saved a newer revision first, the server returns `409 DESIGN_REVISION_CONFLICT` rather than silently overwriting it.

The server validates:

- ownership,
- node count,
- node IDs,
- finite dimensions and transforms,
- valid primitive parameters,
- valid boolean references,
- no circular operation graph,
- maximum stored document size.

## Solid operations

Manifold runs as WebAssembly in the browser. Primitive parameters are converted into solid objects, their transforms are applied, then boolean nodes recursively combine their two source solids.

The generated mesh is converted into a Three.js `BufferGeometry` for display.

## GLB output

The browser builds each final top-level solid, creates a Three.js scene and uses `GLTFExporter` with binary output enabled. Each final solid remains a separately named mesh in the GLB where possible.

Two output paths are available:

1. **Download GLB** downloads the generated file to the user's computer.
2. **Publish to Review** uploads the generated GLB to the existing CollabCAD review system.

If Review Mode already contains a model, CollabCAD asks for confirmation before replacing it. Existing issue markers are removed during replacement because their 3D coordinates belong to the superseded geometry.

## Scope boundary

V1 intentionally does not include:

- 2D sketches,
- sketch constraints,
- extrude/revolve from sketches,
- fillets or chamfers,
- STEP import/export,
- assembly mates,
- simultaneous multi-user editing,
- a SolidWorks-style feature timeline.

Those require a larger CAD kernel/editor layer and should be implemented separately rather than making V1 unreliable.

## Libraries

Manifold provides robust solid boolean operations in a modern browser through WebAssembly. Three.js `GLTFExporter` generates binary glTF/GLB output.
