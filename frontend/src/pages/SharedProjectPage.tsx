import { useCallback, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'

import { getApiErrorCode, getApiErrorMessage } from '../api/errors'
import { getSharedProject } from '../api/sharesApi'
import { IssueSidebar } from '../components/issues/IssueSidebar'
import { ModelViewer } from '../components/viewer/ModelViewer'
import { useViewerStore } from '../stores/viewerStore'
import type { ModelSelection, ViewerMode } from '../types/viewer'
import { formatDate } from '../utils/format'
import { formatVector } from '../utils/modelScene'

export function SharedProjectPage() {
  const { token = '' } = useParams()
  const [selection, setSelection] = useState<ModelSelection | null>(null)
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null)
  const [focusIssueRequest, setFocusIssueRequest] = useState(0)
  const viewerMode = useViewerStore((state) => state.viewerMode)
  const setViewerMode = useViewerStore((state) => state.setViewerMode)

  const sharedQuery = useQuery({
    queryKey: ['shared-project', token],
    queryFn: () => getSharedProject(token),
    enabled: Boolean(token),
    retry: false,
  })

  const issues = sharedQuery.data?.issues ?? []
  const selectedIssue = useMemo(
    () => issues.find((issue) => issue.id === selectedIssueId) ?? null,
    [issues, selectedIssueId],
  )

  const handleSelectionChange = useCallback((nextSelection: ModelSelection | null) => {
    setSelection(nextSelection)
    if (nextSelection) setSelectedIssueId(null)
  }, [])

  const handleViewerModeChange = useCallback((mode: ViewerMode) => {
    setViewerMode(mode === 'place-issue' ? 'navigate' : mode)
  }, [setViewerMode])

  const handleSelectIssue = useCallback((issueId: string) => {
    setSelectedIssueId(issueId)
    setSelection(null)
    setViewerMode('navigate')
    setFocusIssueRequest((value) => value + 1)
  }, [setViewerMode])

  if (sharedQuery.isPending) {
    return (
      <div className="shared-page-shell">
        <PublicHeader />
        <main className="shared-loading" role="status">
          <span className="viewer-spinner" aria-hidden="true" />
          <h1>Opening shared review…</h1>
          <p>Loading the project, model and issues.</p>
        </main>
      </div>
    )
  }

  if (sharedQuery.isError || !sharedQuery.data) {
    const unavailable = getApiErrorCode(sharedQuery.error) === 'SHARE_LINK_UNAVAILABLE'
    return (
      <div className="shared-page-shell">
        <PublicHeader />
        <main className="shared-error-page">
          <div className="viewer-failure-mark">!</div>
          <h1>{unavailable ? 'This review link is unavailable' : 'The review could not be loaded'}</h1>
          <p>
            {unavailable
              ? 'The link may be invalid, expired or revoked by the project owner.'
              : getApiErrorMessage(sharedQuery.error, 'Check your connection and try again.')}
          </p>
          <Link className="button button-secondary" to="/login">Go to CollabCAD</Link>
        </main>
      </div>
    )
  }

  const { project, model, expires_at: expiresAt } = sharedQuery.data
  const highlightedComponentPath = selection?.path ?? selectedIssue?.component_path ?? null

  return (
    <div className="shared-page-shell">
      <PublicHeader />
      <main className="project-page project-review-page shared-review-page">
        <section className="shared-review-heading">
          <div>
            <p className="eyebrow">Read-only engineering review</p>
            <h1>{project.name}</h1>
            <p className="muted">{project.description || 'No project description was provided.'}</p>
          </div>
          <div className="shared-review-status">
            <span className="read-only-pill">View only</span>
            {expiresAt ? <span>Link expires {formatDate(expiresAt)}</span> : <span>Link has no expiry</span>}
          </div>
        </section>

        {!model ? (
          <section className="empty-state shared-empty-state">
            <h2>No model has been uploaded</h2>
            <p>The project owner shared this review before adding a model.</p>
          </section>
        ) : (
          <section className="review-layout review-layout-viewer review-layout-issues">
            <ModelViewer
              modelAccess={{ kind: 'shared', token }}
              filename={model.original_filename}
              modelUnit={project.model_unit}
              selection={selection}
              highlightedComponentPath={highlightedComponentPath}
              issues={issues}
              selectedIssueId={selectedIssueId}
              viewerMode={viewerMode}
              focusIssueRequest={focusIssueRequest}
              readOnly
              onSelectionChange={handleSelectionChange}
              onViewerModeChange={handleViewerModeChange}
              onSelectIssue={handleSelectIssue}
            />

            <aside className="model-panel viewer-side-panel issue-review-panel">
              <IssueSidebar
                issues={issues}
                selectedIssueId={selectedIssueId}
                isLoading={false}
                readOnly
                onSelectIssue={handleSelectIssue}
                onCloseIssue={() => setSelectedIssueId(null)}
              />

              {selection && !selectedIssueId ? (
                <section className="selection-panel compact-selection-panel" aria-live="polite">
                  <p className="eyebrow">Selected component</p>
                  <h2>{selection.name}</h2>
                  <dl className="metadata-list component-metadata">
                    <div><dt>Path</dt><dd className="path-value">{selection.path}</dd></div>
                    <div><dt>Visible</dt><dd>{selection.visible ? 'Yes' : 'No'}</dd></div>
                    <div><dt>Position</dt><dd>{formatVector(selection.position)}</dd></div>
                    <div><dt>Rotation</dt><dd>{formatVector(selection.rotationDegrees)}°</dd></div>
                    <div><dt>Scale</dt><dd>{formatVector(selection.scale)}</dd></div>
                    <div><dt>Material</dt><dd>{selection.materialName}</dd></div>
                    <div><dt>Vertices</dt><dd>{selection.vertexCount.toLocaleString()}</dd></div>
                    <div><dt>Triangles</dt><dd>{selection.triangleCount.toLocaleString()}</dd></div>
                  </dl>
                  <button
                    className="button button-secondary clear-selection-button"
                    type="button"
                    onClick={() => setSelection(null)}
                  >
                    Clear selection
                  </button>
                </section>
              ) : null}

              <details className="model-file-details">
                <summary>Review information</summary>
                <section className="model-file-section">
                  <h2>{model.original_filename}</h2>
                  <p className="measurement-warning">Measurements depend on the model’s exported scale.</p>
                  <dl className="metadata-list">
                    <div><dt>Model units</dt><dd>{project.model_unit}</dd></div>
                    <div><dt>Issues</dt><dd>{issues.length}</dd></div>
                    <div><dt>Project created</dt><dd>{formatDate(project.created_at)}</dd></div>
                  </dl>
                </section>
              </details>
            </aside>
          </section>
        )}
      </main>
    </div>
  )
}

function PublicHeader() {
  return (
    <header className="public-header">
      <Link className="brand-link" to="/">
        <span className="brand-mark">C</span>
        <span>
          <strong>CollabCAD</strong>
          <small>Shared review</small>
        </span>
      </Link>
      <Link className="button button-secondary button-small" to="/login">Owner login</Link>
    </header>
  )
}
