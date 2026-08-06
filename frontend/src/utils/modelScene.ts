import * as THREE from 'three'

import type {
  ComponentTreeNode,
  ModelSelection,
  VectorValues,
} from '../types/viewer'
import type { ModelUnit } from '../types/project'

function cleanName(value: string): string {
  const cleaned = value.trim().replaceAll('/', '_')
  return cleaned || 'Unnamed'
}

function objectSegment(object: THREE.Object3D): string {
  if (!object.parent) {
    return cleanName(object.name || 'Root')
  }

  const index = object.parent.children.indexOf(object)
  return `${cleanName(object.name || object.type)}[${Math.max(index, 0)}]`
}

export function getDeterministicObjectPath(
  object: THREE.Object3D,
  root: THREE.Object3D,
): string {
  const segments: string[] = []
  let current: THREE.Object3D | null = object

  while (current) {
    segments.unshift(current === root ? cleanName(root.name || 'Root') : objectSegment(current))
    if (current === root) break
    current = current.parent
  }

  if (current !== root) return `/${objectSegment(object)}`
  return `/${segments.join('/')}`
}

function vectorValues(vector: THREE.Vector3): VectorValues {
  return { x: vector.x, y: vector.y, z: vector.z }
}

function materialNames(object: THREE.Object3D): string {
  if (!(object instanceof THREE.Mesh)) return 'Not applicable'
  const materials = Array.isArray(object.material) ? object.material : [object.material]
  return materials
    .map((item, index) => item.name.trim() || `Material ${index + 1}`)
    .join(', ')
}

export function createModelSelection(
  object: THREE.Object3D,
  root: THREE.Object3D,
): ModelSelection {
  const worldPosition = new THREE.Vector3()
  const worldQuaternion = new THREE.Quaternion()
  const worldScale = new THREE.Vector3()
  object.matrixWorld.decompose(worldPosition, worldQuaternion, worldScale)

  const rotation = new THREE.Euler().setFromQuaternion(worldQuaternion, 'XYZ')
  let vertexCount = 0
  let triangleCount = 0

  if (object instanceof THREE.Mesh) {
    const positionAttribute = object.geometry.getAttribute('position')
    vertexCount = positionAttribute?.count ?? 0
    triangleCount = object.geometry.index
      ? Math.floor(object.geometry.index.count / 3)
      : Math.floor(vertexCount / 3)
  } else {
    object.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return
      const positionAttribute = child.geometry.getAttribute('position')
      const childVertexCount = positionAttribute?.count ?? 0
      vertexCount += childVertexCount
      triangleCount += child.geometry.index
        ? Math.floor(child.geometry.index.count / 3)
        : Math.floor(childVertexCount / 3)
    })
  }

  return {
    path: getDeterministicObjectPath(object, root),
    name: object.name.trim() || object.type,
    type: object.type,
    visible: object.visible,
    position: vectorValues(worldPosition),
    rotationDegrees: {
      x: THREE.MathUtils.radToDeg(rotation.x),
      y: THREE.MathUtils.radToDeg(rotation.y),
      z: THREE.MathUtils.radToDeg(rotation.z),
    },
    scale: vectorValues(worldScale),
    materialName: materialNames(object),
    vertexCount,
    triangleCount,
  }
}

function hasMeshDescendant(object: THREE.Object3D): boolean {
  if (object instanceof THREE.Mesh) return true
  return object.children.some(hasMeshDescendant)
}

export function buildComponentTree(root: THREE.Object3D): ComponentTreeNode[] {
  const buildNode = (object: THREE.Object3D): ComponentTreeNode | null => {
    if (!hasMeshDescendant(object)) return null
    const children = object.children
      .map(buildNode)
      .filter((node): node is ComponentTreeNode => node !== null)

    return {
      id: getDeterministicObjectPath(object, root),
      name: object.name.trim() || object.type,
      path: getDeterministicObjectPath(object, root),
      type: object.type,
      children,
    }
  }

  const rootNode = buildNode(root)
  return rootNode ? [rootNode] : []
}

export function isPathWithin(path: string, parentPath: string): boolean {
  return path === parentPath || path.startsWith(`${parentPath}/`)
}

export function isComponentVisible(
  path: string,
  hiddenPaths: Set<string>,
  isolatedPath: string | null,
): boolean {
  if (isolatedPath) {
    return isPathWithin(path, isolatedPath) || isPathWithin(isolatedPath, path)
  }

  for (const hiddenPath of hiddenPaths) {
    if (isPathWithin(path, hiddenPath)) return false
  }
  return true
}

export function calculateFitDistance(
  radius: number,
  verticalFovDegrees: number,
  aspectRatio: number,
): number {
  const safeRadius = Math.max(Math.abs(radius), 0.001)
  const verticalFov = THREE.MathUtils.degToRad(verticalFovDegrees)
  const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * Math.max(aspectRatio, 0.1))
  const limitingFov = Math.min(verticalFov, horizontalFov)
  return Math.max(safeRadius / Math.tan(limitingFov / 2), safeRadius * 1.2) * 1.45
}

export function formatViewerNumber(value: number): string {
  if (!Number.isFinite(value)) return '0.00'
  const normalised = Math.abs(value) < 0.0005 ? 0 : value
  return normalised.toFixed(2)
}

export function formatVector(values: VectorValues): string {
  return `[${formatViewerNumber(values.x)}, ${formatViewerNumber(values.y)}, ${formatViewerNumber(values.z)}]`
}

export function distanceBetweenPoints(a: VectorValues, b: VectorValues): number {
  return Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)
}

const UNIT_SYMBOLS: Record<ModelUnit, string> = {
  millimetres: 'mm',
  centimetres: 'cm',
  metres: 'm',
  inches: 'in',
}

export function formatMeasurementDistance(distance: number, unit: ModelUnit): string {
  const absoluteDistance = Math.abs(distance)
  const decimals = absoluteDistance >= 100 ? 1 : absoluteDistance >= 10 ? 2 : 3
  return `${distance.toFixed(decimals)} ${UNIT_SYMBOLS[unit]}`
}
