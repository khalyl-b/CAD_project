import { useCallback, useEffect, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'

import { getApiErrorMessage } from '../../api/errors'
import { getModelFileBlob } from '../../api/modelsApi'
import { getSharedModelFileBlob } from '../../api/sharesApi'
import { useViewerStore } from '../../stores/viewerStore'
import type { Issue, IssuePlacement } from '../../types/issue'
import type { ModelUnit } from '../../types/project'
import type {
  ComponentTreeNode,
  FitSelectionCommand,
  ModelSelection,
  SelectionCommand,
  ViewerMode,
} from '../../types/viewer'
import { ComponentTree } from './ComponentTree'
import { ModelScene } from './ModelScene'
import { ViewerErrorBoundary } from './ViewerErrorBoundary'
import { ViewerToolbar } from './ViewerToolbar'

export type ModelAccess =
  | { kind: 'private'; modelId: string }
  | { kind: 'shared'; token: string }

interface ModelViewerProps {
  modelAccess: ModelAccess
  filename: string
  modelUnit: ModelUnit
  selection: ModelSelection | null
  highlightedComponentPath: string | null
  issues: Issue[]
  selectedIssueId: string | null
  viewerMode: ViewerMode
  focusIssueRequest: number
  readOnly?: boolean
  onSelectionChange: (selection: ModelSelection | null) => void
  onViewerModeChange: (mode: ViewerMode) => void
  onPlaceIssue?: (placement: IssuePlacement) => void
  onSelectIssue: (issueId: string) => void
}

export function ModelViewer({
  modelAccess,
  filename,
  modelUnit,
  selection,
  highlightedComponentPath,
  issues,
  selectedIssueId,
  viewerMode,
  focusIssueRequest,
  readOnly = false,
  onSelectionChange,
  onViewerModeChange,
  onPlaceIssue,
  onSelectIssue,
}: ModelViewerProps) {
  const viewerRef = useRef<HTMLDivElement | null>(null)
  const [modelUrl, setModelUrl] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [showGrid, setShowGrid] = useState(true)
  const [wireframe, setWireframe] = useState(false)
  const [fitViewRequest, setFitViewRequest] = useState(0)
  const [resetCameraRequest, setResetCameraRequest] = useState(0)
  const [componentTree, setComponentTree] = useState<ComponentTreeNode[]>([])
  const [selectionCommand, setSelectionCommand] = useState<SelectionCommand | null>(null)
  const [fitSelectionCommand, setFitSelectionCommand] = useState<FitSelectionCommand | null>(null)

  const hiddenPaths = useViewerStore((state) => state.hiddenComponentPaths)
  const isolatedPath = useViewerStore((state) => state.isolatedComponentPath)
  const measurementPoints = useViewerStore((state) => state.measurementPoints)
  const setSelectedComponentPath = useViewerStore((state) => state.setSelectedComponentPath)
  const hideComponent = useViewerStore((state) => state.hideComponent)
  const showComponent = useViewerStore((state) => state.showComponent)
  const isolateComponent = useViewerStore((state) => state.isolateComponent)
  const exitIsolation = useViewerStore((state) => state.exitIsolation)
  const showAllComponents = useViewerStore((state) => state.showAllComponents)
  const addMeasurementPoint = useViewerStore((state) => state.addMeasurementPoint)
  const clearMeasurement = useViewerStore((state) => state.clearMeasurement)
  const cancelActiveTool = useViewerStore((state) => state.cancelActiveTool)
  const resetViewer = useViewerStore((state) => state.resetViewer)

  const accessKey = modelAccess.kind === 'private'
    ? `private:${modelAccess.modelId}`
    : `shared:${modelAccess.token}`

  useEffect(() => {
    let active = true
    let objectUrl: string | null = null

    setModelUrl(null)
    setLoadError(null)
    setComponentTree([])
    setSelectionCommand(null)
    setFitSelectionCommand(null)
    resetViewer()
    onSelectionChange(null)

    const request = modelAccess.kind === 'private'
      ? getModelFileBlob(modelAccess.modelId)
      : getSharedModelFileBlob(modelAccess.token)

    request
      .then((blob) => {
        if (!active) return
        objectUrl = URL.createObjectURL(blob)
        setModelUrl(objectUrl)
      })
      .catch((error: unknown) => {
        if (active) {
          setLoadError(getApiErrorMessage(error, 'The model file could not be downloaded.'))
        }
      })

    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  // accessKey deliberately captures either the private model ID or the shared token.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessKey, onSelectionChange, resetViewer])

  useEffect(() => {
    setSelectedComponentPath(highlightedComponentPath)
  }, [highlightedComponentPath, setSelectedComponentPath])

  useEffect(() => {
    if (readOnly && viewerMode === 'place-issue') onViewerModeChange('navigate')
  }, [onViewerModeChange, readOnly, viewerMode])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || viewerMode === 'navigate') return
      cancelActiveTool()
      onViewerModeChange('navigate')
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [cancelActiveTool, onViewerModeChange, viewerMode])

  const openFullscreen = async () => {
    try {
      if (!document.fullscreenElement) await viewerRef.current?.requestFullscreen()
      else await document.exitFullscreen()
    } catch {
      setLoadError('Fullscreen mode is not available in this browser.')
    }
  }

  const showAll = () => {
    showAllComponents()
    onSelectionChange(null)
  }

  const toggleIssueMode = () => {
    if (readOnly) return
    clearMeasurement()
    if (viewerMode === 'place-issue') {
      onViewerModeChange('navigate')
      return
    }
    onSelectionChange(null)
    onViewerModeChange('place-issue')
  }

  const toggleMeasureMode = () => {
    if (viewerMode === 'measure') {
      clearMeasurement()
      onViewerModeChange('navigate')
      return
    }
    clearMeasurement()
    onSelectionChange(null)
    onViewerModeChange('measure')
  }

  const selectPath = (path: string) => {
    setSelectionCommand((current) => ({
      path,
      requestId: (current?.requestId ?? 0) + 1,
    }))
  }

  const fitPath = (path: string) => {
    selectPath(path)
    setFitSelectionCommand((current) => ({
      path,
      requestId: (current?.requestId ?? 0) + 1,
    }))
  }

  const handleSelection = useCallback(
    (nextSelection: ModelSelection) => {
      setSelectedComponentPath(nextSelection.path)
      onSelectionChange(nextSelection)
    },
    [onSelectionChange, setSelectedComponentPath],
  )

  const clearSelection = () => {
    setSelectedComponentPath(null)
    onSelectionChange(null)
  }

  const measurementInstruction = measurementPoints.length === 0
    ? 'Select the first point'
    : 'Select the second point'

  const handlePlaceIssue = (placement: IssuePlacement) => {
    if (!readOnly) onPlaceIssue?.(placement)
  }

  return (
    <div className={`model-viewer viewer-mode-${viewerMode}`} ref={viewerRef}>
      <ViewerToolbar
        showGrid={showGrid}
        wireframe={wireframe}
        viewerMode={viewerMode}
        hasMeasurement={measurementPoints.length > 0}
        isolated={Boolean(isolatedPath)}
        readOnly={readOnly}
        onToggleIssueMode={toggleIssueMode}
        onToggleMeasureMode={toggleMeasureMode}
        onClearMeasurement={clearMeasurement}
        onFitView={() => setFitViewRequest((value) => value + 1)}
        onResetCamera={() => setResetCameraRequest((value) => value + 1)}
        onToggleGrid={() => setShowGrid((value) => !value)}
        onToggleWireframe={() => setWireframe((value) => !value)}
        onShowAll={showAll}
        onExitIsolation={exitIsolation}
        onFullscreen={openFullscreen}
      />

      <div className="viewer-canvas-wrap">
        {!modelUrl && !loadError ? (
          <div className="viewer-fetching" role="status">
            <span className="viewer-spinner" aria-hidden="true" />
            <strong>Downloading {filename}</strong>
            <span>{readOnly ? 'Loading the shared model securely.' : 'The model is kept private while it is loaded.'}</span>
          </div>
        ) : null}

        {loadError ? (
          <div className="viewer-failure" role="alert">
            <div className="viewer-failure-mark">!</div>
            <h2>The model could not be loaded</h2>
            <p>{loadError}</p>
          </div>
        ) : null}

        {!readOnly && viewerMode === 'place-issue' && modelUrl ? (
          <div className="placement-instruction" role="status">
            <strong>Click the exact point where the problem is located</strong>
            <span>Press Escape or Cancel add issue to stop.</span>
          </div>
        ) : null}

        {viewerMode === 'measure' && modelUrl ? (
          <div className="placement-instruction measurement-instruction" role="status">
            <strong>{measurementInstruction}</strong>
            <span>Measurements use the project’s selected model units.</span>
          </div>
        ) : null}

        {isolatedPath ? (
          <div className="isolation-banner" role="status">
            Isolation active
            <button type="button" onClick={exitIsolation}>Exit</button>
          </div>
        ) : null}

        {modelUrl ? (
          <>
            <ComponentTree
              nodes={componentTree}
              selectedPath={highlightedComponentPath ?? selection?.path ?? null}
              hiddenPaths={hiddenPaths}
              isolatedPath={isolatedPath}
              onSelect={selectPath}
              onHide={hideComponent}
              onShow={showComponent}
              onIsolate={isolateComponent}
              onFit={fitPath}
            />
            {selection ? (
              <div className="selection-context-actions" aria-label="Selected component actions">
                <strong>{selection.name}</strong>
                <button type="button" onClick={() => hideComponent(selection.path)}>Hide</button>
                <button type="button" onClick={() => isolateComponent(selection.path)}>Isolate</button>
                <button type="button" onClick={() => fitPath(selection.path)}>Fit selection</button>
              </div>
            ) : null}
            <ViewerErrorBoundary resetKey={modelUrl}>
              <Canvas
                dpr={[1, 2]}
                shadows
                camera={{ position: [4, 3, 6], fov: 45 }}
                onPointerMissed={() => {
                  if (viewerMode === 'navigate') clearSelection()
                }}
                gl={{ antialias: true, alpha: false }}
              >
                <ModelScene
                  url={modelUrl}
                  selectedPath={highlightedComponentPath}
                  hiddenPaths={hiddenPaths}
                  isolatedPath={isolatedPath}
                  showGrid={showGrid}
                  wireframe={wireframe}
                  fitViewRequest={fitViewRequest}
                  resetCameraRequest={resetCameraRequest}
                  viewerMode={readOnly && viewerMode === 'place-issue' ? 'navigate' : viewerMode}
                  issues={issues}
                  selectedIssueId={selectedIssueId}
                  focusIssueRequest={focusIssueRequest}
                  measurementPoints={measurementPoints}
                  modelUnit={modelUnit}
                  selectionCommand={selectionCommand}
                  fitSelectionCommand={fitSelectionCommand}
                  onComponentsReady={setComponentTree}
                  onSelect={handleSelection}
                  onPlaceIssue={handlePlaceIssue}
                  onMeasurePoint={addMeasurementPoint}
                  onSelectIssue={onSelectIssue}
                />
              </Canvas>
            </ViewerErrorBoundary>
          </>
        ) : null}
      </div>

      <div className="viewer-help" aria-label="Viewer instructions">
        <span><strong>Rotate:</strong> left drag</span>
        <span><strong>Pan:</strong> right drag</span>
        <span><strong>Zoom:</strong> wheel</span>
        <span><strong>{viewerMode === 'place-issue' ? 'Place issue:' : viewerMode === 'measure' ? 'Measure:' : 'Select:'}</strong> click a part</span>
      </div>
    </div>
  )
}
