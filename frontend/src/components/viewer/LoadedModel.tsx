import { useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import type { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js'

import type {
  ComponentTreeNode,
  FitSelectionCommand,
  ModelBounds,
  ModelPointHit,
  ModelSelection,
  ObjectBounds,
  SelectionCommand,
  ViewerMode,
} from '../../types/viewer'
import {
  buildComponentTree,
  createModelSelection,
  getDeterministicObjectPath,
  isComponentVisible,
  isPathWithin,
} from '../../utils/modelScene'

interface LoadedModelProps {
  url: string
  selectedPath: string | null
  hiddenPaths: Set<string>
  isolatedPath: string | null
  wireframe: boolean
  viewerMode: ViewerMode
  selectionCommand: SelectionCommand | null
  fitSelectionCommand: FitSelectionCommand | null
  onBoundsReady: (bounds: ModelBounds) => void
  onComponentsReady: (tree: ComponentTreeNode[]) => void
  onSelect: (selection: ModelSelection) => void
  onPointHit: (hit: ModelPointHit) => void
  onMeasurePoint: (hit: ModelPointHit) => void
  onSelectionBounds: (bounds: ObjectBounds) => void
}

type AdjustableMaterial = THREE.Material & {
  color?: THREE.Color
  emissive?: THREE.Color
  emissiveIntensity?: number
  wireframe?: boolean
}

interface MaterialSnapshot {
  color?: number
  emissive?: number
  emissiveIntensity?: number
  wireframe?: boolean
}

const SNAPSHOT_KEY = 'collabcadMaterialSnapshot'

function cloneMaterial(material: THREE.Material): THREE.Material {
  const cloned = material.clone() as AdjustableMaterial
  const snapshot: MaterialSnapshot = {}

  if (cloned.color instanceof THREE.Color) snapshot.color = cloned.color.getHex()
  if (cloned.emissive instanceof THREE.Color) snapshot.emissive = cloned.emissive.getHex()
  if (typeof cloned.emissiveIntensity === 'number') snapshot.emissiveIntensity = cloned.emissiveIntensity
  if (typeof cloned.wireframe === 'boolean') snapshot.wireframe = cloned.wireframe

  cloned.userData[SNAPSHOT_KEY] = snapshot
  return cloned
}

function restoreAndStyleMaterial(
  material: THREE.Material,
  selected: boolean,
  wireframe: boolean,
) {
  const adjustable = material as AdjustableMaterial
  const snapshot = adjustable.userData[SNAPSHOT_KEY] as MaterialSnapshot | undefined

  if (snapshot?.color !== undefined && adjustable.color) adjustable.color.setHex(snapshot.color)
  if (snapshot?.emissive !== undefined && adjustable.emissive) adjustable.emissive.setHex(snapshot.emissive)
  if (snapshot?.emissiveIntensity !== undefined) adjustable.emissiveIntensity = snapshot.emissiveIntensity
  if (typeof adjustable.wireframe === 'boolean') adjustable.wireframe = wireframe || Boolean(snapshot?.wireframe)

  if (selected) {
    if (adjustable.emissive) {
      adjustable.emissive.setHex(0x2857d6)
      adjustable.emissiveIntensity = Math.max(adjustable.emissiveIntensity ?? 0, 0.75)
    } else if (adjustable.color) {
      adjustable.color.lerp(new THREE.Color(0x2857d6), 0.55)
    }
  }

  adjustable.needsUpdate = true
}

function pointHitFromEvent(
  event: ThreeEvent<MouseEvent>,
  scene: THREE.Object3D,
): ModelPointHit {
  const localNormal = event.face?.normal.clone() ?? null
  const worldNormal = localNormal
    ? localNormal
        .applyMatrix3(new THREE.Matrix3().getNormalMatrix(event.object.matrixWorld))
        .normalize()
    : null

  return {
    componentPath: getDeterministicObjectPath(event.object, scene),
    componentName: event.object.name.trim() || 'Unnamed component',
    position: { x: event.point.x, y: event.point.y, z: event.point.z },
    normal: worldNormal
      ? { x: worldNormal.x, y: worldNormal.y, z: worldNormal.z }
      : null,
  }
}

export function LoadedModel({
  url,
  selectedPath,
  hiddenPaths,
  isolatedPath,
  wireframe,
  viewerMode,
  selectionCommand,
  fitSelectionCommand,
  onBoundsReady,
  onComponentsReady,
  onSelect,
  onPointHit,
  onMeasurePoint,
  onSelectionBounds,
}: LoadedModelProps) {
  const gltf = useGLTF(url)

  const scene = useMemo(() => {
    const clonedScene = cloneSkeleton(gltf.scene)
    clonedScene.name = clonedScene.name.trim() || 'Model'

    clonedScene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return
      object.castShadow = true
      object.receiveShadow = true
      object.material = Array.isArray(object.material)
        ? object.material.map(cloneMaterial)
        : cloneMaterial(object.material)
    })

    return clonedScene
  }, [gltf.scene])

  const pathMap = useMemo(() => {
    const map = new Map<string, THREE.Object3D>()
    scene.traverse((object) => {
      map.set(getDeterministicObjectPath(object, scene), object)
    })
    return map
  }, [scene])

  const componentTree = useMemo(() => buildComponentTree(scene), [scene])

  const normalisation = useMemo(() => {
    scene.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(scene)

    if (box.isEmpty()) {
      return {
        offset: new THREE.Vector3(),
        bounds: {
          radius: 1,
          size: { x: 2, y: 2, z: 2 },
          groundY: -1,
        } satisfies ModelBounds,
      }
    }

    const centre = box.getCenter(new THREE.Vector3())
    const size = box.getSize(new THREE.Vector3())
    const sphere = box.getBoundingSphere(new THREE.Sphere())

    return {
      offset: centre.clone().multiplyScalar(-1),
      bounds: {
        radius: Math.max(sphere.radius, 0.001),
        size: { x: size.x, y: size.y, z: size.z },
        groundY: box.min.y - centre.y,
      } satisfies ModelBounds,
    }
  }, [scene])

  useEffect(() => onBoundsReady(normalisation.bounds), [normalisation.bounds, onBoundsReady])
  useEffect(() => onComponentsReady(componentTree), [componentTree, onComponentsReady])

  useEffect(() => {
    scene.traverse((object) => {
      const path = getDeterministicObjectPath(object, scene)
      object.visible = object === scene || isComponentVisible(path, hiddenPaths, isolatedPath)

      if (!(object instanceof THREE.Mesh)) return
      const selected = selectedPath ? isPathWithin(path, selectedPath) : false
      const materials = Array.isArray(object.material) ? object.material : [object.material]
      materials.forEach((material) => restoreAndStyleMaterial(material, selected, wireframe))
    })
  }, [hiddenPaths, isolatedPath, scene, selectedPath, wireframe])

  useEffect(() => {
    if (!selectionCommand) return
    const object = pathMap.get(selectionCommand.path)
    if (!object) return
    object.updateWorldMatrix(true, true)
    onSelect(createModelSelection(object, scene))
  }, [onSelect, pathMap, scene, selectionCommand])

  useEffect(() => {
    if (!fitSelectionCommand) return
    const object = pathMap.get(fitSelectionCommand.path)
    if (!object) return

    object.updateWorldMatrix(true, true)
    const box = new THREE.Box3().setFromObject(object)
    if (box.isEmpty()) return
    const sphere = box.getBoundingSphere(new THREE.Sphere())
    const centre = box.getCenter(new THREE.Vector3())
    onSelectionBounds({
      centre: { x: centre.x, y: centre.y, z: centre.z },
      radius: Math.max(sphere.radius, 0.001),
    })
  }, [fitSelectionCommand, onSelectionBounds, pathMap])

  useEffect(() => () => {
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return
      const materials = Array.isArray(object.material) ? object.material : [object.material]
      materials.forEach((material) => material.dispose())
    })
  }, [scene])

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    if (!(event.object instanceof THREE.Mesh)) return

    if (viewerMode === 'place-issue') {
      onPointHit(pointHitFromEvent(event, scene))
      return
    }

    if (viewerMode === 'measure') {
      onMeasurePoint(pointHitFromEvent(event, scene))
      return
    }

    onSelect(createModelSelection(event.object, scene))
  }

  return (
    <group position={normalisation.offset}>
      <primitive object={scene} dispose={null} onClick={handleClick} />
    </group>
  )
}
