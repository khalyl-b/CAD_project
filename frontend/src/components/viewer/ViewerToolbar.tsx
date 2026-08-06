import type { ViewerMode } from '../../types/viewer'

interface ViewerToolbarProps {
  showGrid: boolean
  wireframe: boolean
  viewerMode: ViewerMode
  hasMeasurement: boolean
  isolated: boolean
  readOnly?: boolean
  onToggleIssueMode: () => void
  onToggleMeasureMode: () => void
  onClearMeasurement: () => void
  onFitView: () => void
  onResetCamera: () => void
  onToggleGrid: () => void
  onToggleWireframe: () => void
  onShowAll: () => void
  onExitIsolation: () => void
  onFullscreen: () => void
}

export function ViewerToolbar({
  showGrid,
  wireframe,
  viewerMode,
  hasMeasurement,
  isolated,
  readOnly = false,
  onToggleIssueMode,
  onToggleMeasureMode,
  onClearMeasurement,
  onFitView,
  onResetCamera,
  onToggleGrid,
  onToggleWireframe,
  onShowAll,
  onExitIsolation,
  onFullscreen,
}: ViewerToolbarProps) {
  const placingIssue = viewerMode === 'place-issue'
  const measuring = viewerMode === 'measure'

  return (
    <div className="viewer-toolbar" role="toolbar" aria-label="3D viewer controls">
      {!readOnly ? (
        <button
          type="button"
          className={placingIssue ? 'is-active tool-button' : 'tool-button'}
          aria-pressed={placingIssue}
          onClick={onToggleIssueMode}
          title={placingIssue ? 'Cancel issue placement' : 'Attach an issue to the model'}
        >
          {placingIssue ? 'Cancel add issue' : 'Add issue'}
        </button>
      ) : null}
      <button
        type="button"
        className={measuring ? 'is-active tool-button' : 'tool-button'}
        aria-pressed={measuring}
        onClick={onToggleMeasureMode}
        title={measuring ? 'Cancel measurement' : 'Measure between two points'}
      >
        {measuring ? 'Cancel measure' : 'Measure distance'}
      </button>
      {hasMeasurement ? (
        <button type="button" onClick={onClearMeasurement} title="Remove the measurement">
          Clear measurement
        </button>
      ) : null}
      <span className="toolbar-divider" aria-hidden="true" />
      <button type="button" onClick={onFitView} title="Fit the complete model in view">
        Fit view
      </button>
      <button type="button" onClick={onResetCamera} title="Return to the starting camera angle">
        Reset camera
      </button>
      <button
        type="button"
        className={showGrid ? 'is-active' : ''}
        aria-pressed={showGrid}
        onClick={onToggleGrid}
      >
        Grid
      </button>
      <button
        type="button"
        className={wireframe ? 'is-active' : ''}
        aria-pressed={wireframe}
        onClick={onToggleWireframe}
      >
        Wireframe
      </button>
      {isolated ? (
        <button type="button" className="is-active" onClick={onExitIsolation}>
          Exit isolation
        </button>
      ) : null}
      <button type="button" onClick={onShowAll} title="Make every model component visible">
        Show all
      </button>
      <button type="button" onClick={onFullscreen} title="Open the viewer in fullscreen">
        Fullscreen
      </button>
    </div>
  )
}
