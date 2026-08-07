import * as THREE from 'three'
import Module from 'manifold-3d'
import manifoldWasmUrl from 'manifold-3d/manifold.wasm?url'

import type { DesignDocument, DesignNode } from '../types/design'

interface ManifoldMesh {
  numProp: number
  vertProperties: Float32Array
  triVerts: Uint32Array
}

interface ManifoldSolid {
  scale: (value: number | readonly [number, number, number]) => ManifoldSolid
  rotate: (value: readonly [number, number, number]) => ManifoldSolid
  translate: (value: readonly [number, number, number]) => ManifoldSolid
  add: (other: ManifoldSolid) => ManifoldSolid
  subtract: (other: ManifoldSolid) => ManifoldSolid
  calculateNormals: (normalIdx?: number, minSharpAngle?: number) => ManifoldSolid
  isEmpty: () => boolean
  getMesh: (normalIdx?: number) => ManifoldMesh
  delete: () => void
}

interface ManifoldRuntime {
  setup: () => void
  Manifold: {
    cube: (size?: number | readonly [number, number, number], center?: boolean) => ManifoldSolid
    cylinder: (
      height: number,
      radiusLow: number,
      radiusHigh?: number,
      circularSegments?: number,
      center?: boolean,
    ) => ManifoldSolid
    sphere: (radius: number, circularSegments?: number) => ManifoldSolid
  }
}

type ModuleFactory = (options?: { locateFile?: (path: string) => string }) => Promise<ManifoldRuntime>

let runtimePromise: Promise<ManifoldRuntime> | null = null

export function loadSolidEngine(): Promise<ManifoldRuntime> {
  if (!runtimePromise) {
    runtimePromise = (Module as unknown as ModuleFactory)({
      locateFile: (path) => (path.endsWith('.wasm') ? manifoldWasmUrl : path),
    }).then((runtime) => {
      runtime.setup()
      return runtime
    })
  }
  return runtimePromise
}

function replaceSolid(current: ManifoldSolid, next: ManifoldSolid): ManifoldSolid {
  current.delete()
  return next
}

function applyNodeTransform(solid: ManifoldSolid, node: DesignNode): ManifoldSolid {
  let transformed = solid
  const { scale, rotation, position } = node.transform
  transformed = replaceSolid(transformed, transformed.scale(scale))
  transformed = replaceSolid(transformed, transformed.rotate(rotation))
  transformed = replaceSolid(transformed, transformed.translate(position))
  return transformed
}

function primitiveSolid(runtime: ManifoldRuntime, node: DesignNode): ManifoldSolid {
  if (node.node_type !== 'primitive') {
    throw new Error('Expected a primitive design node.')
  }

  let solid: ManifoldSolid
  if (node.primitive_type === 'box') {
    solid = runtime.Manifold.cube(
      [node.parameters.width, node.parameters.height, node.parameters.depth],
      true,
    )
  } else if (node.primitive_type === 'cylinder') {
    solid = runtime.Manifold.cylinder(
      node.parameters.height,
      node.parameters.radius,
      node.parameters.radius,
      Math.round(node.parameters.segments),
      true,
    )
  } else {
    solid = runtime.Manifold.sphere(
      node.parameters.radius,
      Math.round(node.parameters.segments),
    )
  }
  return applyNodeTransform(solid, node)
}

function buildSolidRecursive(
  runtime: ManifoldRuntime,
  document: DesignDocument,
  nodeId: string,
  stack: Set<string>,
): ManifoldSolid {
  if (stack.has(nodeId)) {
    throw new Error('The design contains a circular operation.')
  }
  const node = document.nodes.find((candidate) => candidate.id === nodeId)
  if (!node) throw new Error('A design operation refers to a missing part.')

  if (node.node_type === 'primitive') {
    return primitiveSolid(runtime, node)
  }

  const nextStack = new Set(stack)
  nextStack.add(nodeId)
  const left = buildSolidRecursive(runtime, document, node.left_id, nextStack)
  const right = buildSolidRecursive(runtime, document, node.right_id, nextStack)
  try {
    const combined = node.operation === 'union' ? left.add(right) : left.subtract(right)
    if (combined.isEmpty()) {
      combined.delete()
      throw new Error(
        node.operation === 'union'
          ? 'The join produced an empty solid.'
          : 'The cut removed the entire solid. Move or resize the cutting part.',
      )
    }
    return applyNodeTransform(combined, node)
  } finally {
    left.delete()
    right.delete()
  }
}

function geometryFromSolid(solid: ManifoldSolid): THREE.BufferGeometry {
  let output = solid
  try {
    output = replaceSolid(output, output.calculateNormals(0, 45))
    const mesh = output.getMesh()
    const numProp = mesh.numProp
    const vertexCount = Math.floor(mesh.vertProperties.length / numProp)
    const positions = new Float32Array(vertexCount * 3)
    const normals = numProp >= 6 ? new Float32Array(vertexCount * 3) : null

    for (let vertex = 0; vertex < vertexCount; vertex += 1) {
      const source = vertex * numProp
      const target = vertex * 3
      positions[target] = mesh.vertProperties[source]
      positions[target + 1] = mesh.vertProperties[source + 1]
      positions[target + 2] = mesh.vertProperties[source + 2]
      if (normals) {
        normals[target] = mesh.vertProperties[source + 3]
        normals[target + 1] = mesh.vertProperties[source + 4]
        normals[target + 2] = mesh.vertProperties[source + 5]
      }
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    if (normals) geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
    geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(mesh.triVerts), 1))
    if (!normals) geometry.computeVertexNormals()
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
    return geometry
  } finally {
    output.delete()
  }
}

export async function buildNodeGeometry(
  document: DesignDocument,
  nodeId: string,
): Promise<THREE.BufferGeometry> {
  const runtime = await loadSolidEngine()
  const solid = buildSolidRecursive(runtime, document, nodeId, new Set())
  return geometryFromSolid(solid)
}
