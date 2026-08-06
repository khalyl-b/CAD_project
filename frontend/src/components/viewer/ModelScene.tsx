import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { OrbitControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'

import type { Issue, IssuePlacement } from '../../types/issue'
import type { ModelUnit } from '../../types/project'
import type {
  ComponentTreeNode,
  FitSelectionCommand,
  MeasurementPoint,
  ModelBounds,
  ModelPointHit,
  ModelSelection,
  ObjectBounds,
  SelectionCommand,
  ViewerMode,
} from '../../types/viewer'
import { calculateFitDistance } from '../../utils/modelScene'
import { IssueMarkers } from './IssueMarkers'
import { LoadedModel } from './LoadedModel'
import { LoadingOverlay } from './LoadingOverlay'
import { MeasurementOverlay } from './MeasurementOverlay'

interface ModelSceneProps {
  url: string
  selectedPath: string | null
  hiddenPaths: Set<string>
  isolatedPath: string | null
  showGrid: boolean
  wireframe: boolean
  fitViewRequest: number
  resetCameraRequest: number
  viewerMode: ViewerMode
  issues: Issue[]
  selectedIssueId: string | null
  focusIssueRequest: number
  measurementPoints: MeasurementPoint[]
  modelUnit: ModelUnit
  selectionCommand: SelectionCommand | null
  fitSelectionCommand: FitSelectionCommand | null
  onComponentsReady: (tree: ComponentTreeNode[]) => void
  onSelect: (selection: ModelSelection) => void
  onPlaceIssue: (placement: IssuePlacement) => void
  onMeasurePoint: (hit: ModelPointHit) => void
  onSelectIssue: (issueId: string) => void
}

const RESET_DIRECTION = new THREE.Vector3(1.45, 1.05, 1.7).normalize()

export function ModelScene({
  url,
  selectedPath,
  hiddenPaths,
  isolatedPath,
  showGrid,
  wireframe,
  fitViewRequest,
  resetCameraRequest,
  viewerMode,
  issues,
  selectedIssueId,
  focusIssueRequest,
  measurementPoints,
  modelUnit,
  selectionCommand,
  fitSelectionCommand,
  onComponentsReady,
  onSelect,
  onPlaceIssue,
  onMeasurePoint,
  onSelectIssue,
}: ModelSceneProps) {
  const { camera, size } = useThree()
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const [bounds, setBounds] = useState<ModelBounds | null>(null)
  const firstFitCompleted = useRef(false)

  const fitToBounds = useCallback(
    (target: THREE.Vector3, radius: number, resetDirection: boolean) => {
      if (!(camera instanceof THREE.PerspectiveCamera)) return

      const distance = calculateFitDistance(radius, camera.fov, size.width / size.height)
      const controls = controlsRef.current
      let direction = RESET_DIRECTION.clone()

      if (!resetDirection && controls) {
        direction = camera.position.clone().sub(controls.target)
        if (direction.lengthSq() < 0.000001) direction.copy(RESET_DIRECTION)
        else direction.normalize()
      }

      camera.position.copy(target).addScaledVector(direction, distance)
      camera.near = Math.max(distance / 1000, 0.001)
      camera.far = Math.max(distance * 100, 1000)
      camera.updateProjectionMatrix()

      if (controls) {
        controls.target.copy(target)
        controls.update()
      }
    },
    [camera, size.height, size.width],
  )

  const fitCompleteModel = useCallback(
    (resetDirection: boolean) => {
      if (!bounds) return
      fitToBounds(new THREE.Vector3(0, 0, 0), bounds.radius, resetDirection)
    },
    [bounds, fitToBounds],
  )

  useEffect(() => {
    if (bounds && !firstFitCompleted.current) {
      firstFitCompleted.current = true
      fitCompleteModel(true)
    }
  }, [bounds, fitCompleteModel])

  useEffect(() => {
    if (fitViewRequest > 0) fitCompleteModel(false)
  }, [fitCompleteModel, fitViewRequest])

  useEffect(() => {
    if (resetCameraRequest > 0) fitCompleteModel(true)
  }, [fitCompleteModel, resetCameraRequest])

  const handleSelectionBounds = useCallback(
    (selectionBounds: ObjectBounds) => {
      fitToBounds(
        new THREE.Vector3(
          selectionBounds.centre.x,
          selectionBounds.centre.y,
          selectionBounds.centre.z,
        ),
        selectionBounds.radius,
        false,
      )
    },
    [fitToBounds],
  )

  useEffect(() => {
    if (focusIssueRequest <= 0 || !selectedIssueId) return
    const issue = issues.find((candidate) => candidate.id === selectedIssueId)
    if (!issue) return

    const controls = controlsRef.current
    const target = new THREE.Vector3(issue.position.x, issue.position.y, issue.position.z)

    if (issue.camera) {
      camera.position.fromArray(issue.camera.position)
      if (controls) controls.target.fromArray(issue.camera.target)
    } else {
      const direction = controls
        ? camera.position.clone().sub(controls.target).normalize()
        : RESET_DIRECTION.clone()
      const distance = Math.max((bounds?.radius ?? 1) * 0.65, 0.5)
      camera.position.copy(target).addScaledVector(direction, distance)
      if (controls) controls.target.copy(target)
    }

    if (camera instanceof THREE.PerspectiveCamera) {
      const distance = camera.position.distanceTo(controls?.target ?? target)
      camera.near = Math.max(distance / 1000, 0.001)
      camera.far = Math.max(distance * 100, 1000)
      camera.updateProjectionMatrix()
    }

    controls?.update()
  }, [bounds?.radius, camera, focusIssueRequest, issues, selectedIssueId])

  const handlePointHit = useCallback(
    (hit: ModelPointHit) => {
      const target = controlsRef.current?.target ?? new THREE.Vector3(0, 0, 0)
      onPlaceIssue({
        ...hit,
        camera: {
          position: [camera.position.x, camera.position.y, camera.position.z],
          target: [target.x, target.y, target.z],
        },
      })
    },
    [camera.position, onPlaceIssue],
  )

  const gridSize = bounds ? Math.max(bounds.radius * 8, 10) : 10
  const gridY = bounds ? bounds.groundY - Math.max(bounds.radius * 0.01, 0.001) : -1

  return (
    <>
      <color attach="background" args={['#f3f6fa']} />
      <ambientLight intensity={1.15} />
      <hemisphereLight args={['#ffffff', '#9aa8bb', 0.75]} />
      <directionalLight position={[5, 8, 6]} intensity={2.1} castShadow />
      <directionalLight position={[-5, 3, -4]} intensity={0.7} />

      <Suspense fallback={<LoadingOverlay />}>
        <LoadedModel
          url={url}
          selectedPath={selectedPath}
          hiddenPaths={hiddenPaths}
          isolatedPath={isolatedPath}
          wireframe={wireframe}
          viewerMode={viewerMode}
          selectionCommand={selectionCommand}
          fitSelectionCommand={fitSelectionCommand}
          onBoundsReady={setBounds}
          onComponentsReady={onComponentsReady}
          onSelect={onSelect}
          onPointHit={handlePointHit}
          onMeasurePoint={onMeasurePoint}
          onSelectionBounds={handleSelectionBounds}
        />
        <IssueMarkers
          issues={issues}
          selectedIssueId={selectedIssueId}
          onSelectIssue={onSelectIssue}
        />
        <MeasurementOverlay
          points={measurementPoints}
          unit={modelUnit}
          markerRadius={Math.max((bounds?.radius ?? 1) * 0.012, 0.002)}
        />
      </Suspense>

      {showGrid ? (
        <gridHelper
          args={[gridSize, 40, '#9eabc0', '#d2d9e4']}
          position={[0, gridY, 0]}
        />
      ) : null}

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={bounds ? bounds.radius * 0.08 : 0.05}
        maxDistance={bounds ? bounds.radius * 100 : 1000}
        screenSpacePanning
      />
    </>
  )
}
