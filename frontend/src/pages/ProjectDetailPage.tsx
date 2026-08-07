import { useCallback, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { getApiErrorMessage } from '../api/errors'
import {
  createProjectIssue,
  deleteIssue,
  listProjectIssues,
  updateIssue,
} from '../api/issuesApi'
import { uploadModel } from '../api/modelsApi'
import { deleteProject, getProject, updateProject } from '../api/projectsApi'
import { AppHeader } from '../components/AppHeader'
import { IssueForm } from '../components/issues/IssueForm'
import { IssueSidebar } from '../components/issues/IssueSidebar'
import { ModelUpload } from '../components/projects/ModelUpload'
import { ShareProjectDialog } from '../components/projects/ShareProjectDialog'
import { ModelViewer } from '../components/viewer/ModelViewer'
import type {
  CreateIssueInput,
  IssuePlacement,
  UpdateIssueInput,
} from '../types/issue'
import { useViewerStore } from '../stores/viewerStore'
import type { ModelUnit } from '../types/project'
import type { ModelSelection, ViewerMode } from '../types/viewer'
import { formatBytes, formatDate } from '../utils/format'
import { formatVector } from '../utils/modelScene'

export function ProjectDetailPage() {
  const { projectId = '' } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [issueError, setIssueError] = useState<string | null>(null)
  const [selection, setSelection] = useState<ModelSelection | null>(null)
  const viewerMode = useViewerStore((state) => state.viewerMode)
  const setViewerMode = useViewerStore((state) => state.setViewerMode)
  const [pendingPlacement, setPendingPlacement] = useState<IssuePlacement | null>(null)
  const [selectedIssueId, setSelectedIssueId] = useState<string | null>(null)
  const [focusIssueRequest, setFocusIssueRequest] = useState(0)
  const [shareOpen, setShareOpen] = useState(false)

  const projectQuery = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => getProject(projectId),
    enabled: Boolean(projectId),
  })

  const issuesQuery = useQuery({
    queryKey: ['project-issues', projectId],
    queryFn: () => listProjectIssues(projectId),
    enabled: Boolean(projectId),
  })

  const uploadMutation = useMutation({
    mutationFn: (file: File) => uploadModel(projectId, file),
    onSuccess: async () => {
      setUploadError(null)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['project', projectId] }),
        queryClient.invalidateQueries({ queryKey: ['projects'] }),
      ])
    },
    onError: (requestError) => {
      setUploadError(getApiErrorMessage(requestError, 'The model could not be uploaded.'))
    },
  })

  const createIssueMutation = useMutation({
    mutationFn: (input: CreateIssueInput) => createProjectIssue(projectId, input),
    onSuccess: async (createdIssue) => {
      setIssueError(null)
      setPendingPlacement(null)
      setSelectedIssueId(createdIssue.id)
      setFocusIssueRequest((value) => value + 1)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['project-issues', projectId] }),
        queryClient.invalidateQueries({ queryKey: ['project', projectId] }),
        queryClient.invalidateQueries({ queryKey: ['projects'] }),
      ])
    },
    onError: (requestError) => {
      setIssueError(getApiErrorMessage(requestError, 'The issue could not be created.'))
    },
  })

  const updateIssueMutation = useMutation({
    mutationFn: ({ issueId, changes }: { issueId: string; changes: UpdateIssueInput }) =>
      updateIssue(issueId, changes),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['project-issues', projectId] })
    },
  })

  const deleteIssueMutation = useMutation({
    mutationFn: (issueId: string) => deleteIssue(issueId),
    onSuccess: async () => {
      setSelectedIssueId(null)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['project-issues', projectId] }),
        queryClient.invalidateQueries({ queryKey: ['project', projectId] }),
        queryClient.invalidateQueries({ queryKey: ['projects'] }),
      ])
    },
  })

  const updateProjectMutation = useMutation({
    mutationFn: (modelUnit: ModelUnit) => updateProject(projectId, { model_unit: modelUnit }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['project', projectId] }),
        queryClient.invalidateQueries({ queryKey: ['projects'] }),
      ])
    },
  })

  const deleteProjectMutation = useMutation({
    mutationFn: () => deleteProject(projectId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['projects'] })
      navigate('/projects', { replace: true })
    },
  })

  const issues = issuesQuery.data ?? []
  const selectedIssue = useMemo(
    () => issues.find((issue) => issue.id === selectedIssueId) ?? null,
    [issues, selectedIssueId],
  )

  const handleSelectionChange = useCallback((nextSelection: ModelSelection | null) => {
    setSelection(nextSelection)
    if (nextSelection) setSelectedIssueId(null)
  }, [])

  const handleViewerModeChange = useCallback((mode: ViewerMode) => {
    setViewerMode(mode)
    if (mode !== 'place-issue') setIssueError(null)
  }, [])

  const handlePlaceIssue = useCallback((placement: IssuePlacement) => {
    setPendingPlacement(placement)
    setViewerMode('navigate')
    setSelection(null)
    setSelectedIssueId(null)
    setIssueError(null)
  }, [])

  const handleSelectIssue = useCallback((issueId: string) => {
    setSelectedIssueId(issueId)
    setSelection(null)
    setPendingPlacement(null)
    setViewerMode('navigate')
    setFocusIssueRequest((value) => value + 1)
  }, [])

  if (projectQuery.isPending) {
    return (
      <div className="app-shell">
        <AppHeader />
        <main className="page-content"><div className="panel-message">Loading project…</div></main>
      </div>
    )
  }

  if (projectQuery.isError || !projectQuery.data) {
    return (
      <div className="app-shell">
        <AppHeader />
        <main className="page-content">
          <Link className="back-link" to="/projects">← Back to projects</Link>
          <div className="form-error page-error">This project could not be found or loaded.</div>
        </main>
      </div>
    )
  }

  const project = projectQuery.data
  const confirmProjectDelete = () => {
    if (window.confirm(`Delete “${project.name}”? This cannot be undone.`)) {
      deleteProjectMutation.mutate()
    }
  }

  const submitIssue = (values: {
    title: string
    description: string
    priority: 'low' | 'medium' | 'high' | 'critical'
  }) => {
    if (!pendingPlacement || !project.model) return
    createIssueMutation.mutate({
      model_file_id: project.model.id,
      title: values.title,
      description: values.description || undefined,
      priority: values.priority,
      component_path: pendingPlacement.componentPath,
      component_name: pendingPlacement.componentName,
      position: pendingPlacement.position,
      normal: pendingPlacement.normal,
      camera: pendingPlacement.camera,
    })
  }

  const cancelIssueCreation = () => {
    setPendingPlacement(null)
    setIssueError(null)
    setViewerMode('navigate')
  }

  const confirmIssueDelete = (issueId: string) => {
    const issue = issues.find((candidate) => candidate.id === issueId)
    if (window.confirm(`Delete “${issue?.title ?? 'this issue'}”?`)) {
      deleteIssueMutation.mutate(issueId)
    }
  }

  const highlightedComponentPath = selection?.path ?? selectedIssue?.component_path ?? null

  return (
    <div className="app-shell">
      <AppHeader />
      <main className="project-page project-review-page">
        <Link className="back-link" to="/projects">← Back to projects</Link>

        <section className="project-title-row">
          <div>
            <p className="eyebrow">Project</p>
            <h1>{project.name}</h1>
            <p className="muted">{project.description || 'No description has been added.'}</p>
          </div>
          <div className="project-title-actions">
            <Link
              className="button button-primary"
              to={`/projects/${project.id}/design`}
            >
              Design model
            </Link>
            <button
              className="button button-secondary"
              type="button"
              onClick={() => setShareOpen(true)}
            >
              Share review
            </button>
            <button
              className="button button-danger"
              type="button"
              onClick={confirmProjectDelete}
              disabled={deleteProjectMutation.isPending}
            >
              {deleteProjectMutation.isPending ? 'Deleting…' : 'Delete project'}
            </button>
          </div>
        </section>

        {!project.model ? (
          <ModelUpload
            isUploading={uploadMutation.isPending}
            error={uploadError}
            onUpload={(file) => uploadMutation.mutate(file)}
          />
        ) : (
          <section className="review-layout review-layout-viewer review-layout-issues">
            <ModelViewer
              modelAccess={{ kind: 'private', modelId: project.model.id }}
              filename={project.model.original_filename}
              modelUnit={project.model_unit}
              selection={selection}
              highlightedComponentPath={highlightedComponentPath}
              issues={issues}
              selectedIssueId={selectedIssueId}
              viewerMode={viewerMode}
              focusIssueRequest={focusIssueRequest}
              onSelectionChange={handleSelectionChange}
              onViewerModeChange={handleViewerModeChange}
              onPlaceIssue={handlePlaceIssue}
              onSelectIssue={handleSelectIssue}
            />

            <aside className="model-panel viewer-side-panel issue-review-panel">
              {pendingPlacement ? (
                <IssueForm
                  placement={pendingPlacement}
                  isSaving={createIssueMutation.isPending}
                  error={issueError}
                  onSubmit={submitIssue}
                  onCancel={cancelIssueCreation}
                />
              ) : (
                <IssueSidebar
                  issues={issues}
                  selectedIssueId={selectedIssueId}
                  isLoading={issuesQuery.isPending}
                  isUpdating={updateIssueMutation.isPending || deleteIssueMutation.isPending}
                  onSelectIssue={handleSelectIssue}
                  onCloseIssue={() => setSelectedIssueId(null)}
                  onUpdateIssue={(issueId, changes) => updateIssueMutation.mutate({ issueId, changes })}
                  onDeleteIssue={confirmIssueDelete}
                />
              )}

              {selection && !pendingPlacement && !selectedIssueId ? (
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
                <summary>Model file information</summary>
                <section className="model-file-section">
                  <h2>{project.model.original_filename}</h2>
                  <label className="model-unit-setting">
                    Model units
                    <select
                      value={project.model_unit}
                      disabled={updateProjectMutation.isPending}
                      onChange={(event) => updateProjectMutation.mutate(event.target.value as ModelUnit)}
                    >
                      <option value="millimetres">Millimetres (mm)</option>
                      <option value="centimetres">Centimetres (cm)</option>
                      <option value="metres">Metres (m)</option>
                      <option value="inches">Inches (in)</option>
                    </select>
                  </label>
                  <p className="measurement-warning">Measurements depend on the model’s exported scale.</p>
                  <dl className="metadata-list">
                    <div><dt>File size</dt><dd>{formatBytes(project.model.file_size_bytes)}</dd></div>
                    <div><dt>Version</dt><dd>{project.model.version_number}</dd></div>
                    <div><dt>Uploaded</dt><dd>{formatDate(project.model.uploaded_at)}</dd></div>
                    <div><dt>Issues</dt><dd>{issues.length}</dd></div>
                  </dl>
                </section>
              </details>
            </aside>
          </section>
        )}
      </main>
      {shareOpen ? (
        <ShareProjectDialog
          projectId={project.id}
          projectName={project.name}
          onClose={() => setShareOpen(false)}
        />
      ) : null}
    </div>
  )
}
