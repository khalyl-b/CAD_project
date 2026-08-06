import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { getApiErrorMessage } from '../api/errors'
import { uploadModel } from '../api/modelsApi'
import { deleteProject, getProject } from '../api/projectsApi'
import { AppHeader } from '../components/AppHeader'
import { ModelUpload } from '../components/projects/ModelUpload'
import { formatBytes, formatDate } from '../utils/format'

export function ProjectDetailPage() {
  const { projectId = '' } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [uploadError, setUploadError] = useState<string | null>(null)

  const projectQuery = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => getProject(projectId),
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

  const deleteMutation = useMutation({
    mutationFn: () => deleteProject(projectId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['projects'] })
      navigate('/projects', { replace: true })
    },
  })

  if (projectQuery.isPending) {
    return <div className="app-shell"><AppHeader /><main className="page-content"><div className="panel-message">Loading project…</div></main></div>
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
  const confirmDelete = () => {
    if (window.confirm(`Delete “${project.name}”? This cannot be undone.`)) {
      deleteMutation.mutate()
    }
  }

  return (
    <div className="app-shell">
      <AppHeader />
      <main className="project-page">
        <Link className="back-link" to="/projects">← Back to projects</Link>

        <section className="project-title-row">
          <div>
            <p className="eyebrow">Project</p>
            <h1>{project.name}</h1>
            <p className="muted">{project.description || 'No description has been added.'}</p>
          </div>
          <button
            className="button button-danger"
            type="button"
            onClick={confirmDelete}
            disabled={deleteMutation.isPending}
          >
            {deleteMutation.isPending ? 'Deleting…' : 'Delete project'}
          </button>
        </section>

        {!project.model ? (
          <ModelUpload
            isUploading={uploadMutation.isPending}
            error={uploadError}
            onUpload={(file) => uploadMutation.mutate(file)}
          />
        ) : (
          <section className="review-layout">
            <div className="viewer-placeholder">
              <div className="viewer-placeholder-mark">3D</div>
              <h2>3D viewer arrives on Day 3</h2>
              <p>{project.model.original_filename} is uploaded and ready to be displayed.</p>
            </div>
            <aside className="model-panel">
              <p className="eyebrow">Uploaded model</p>
              <h2>{project.model.original_filename}</h2>
              <dl className="metadata-list">
                <div><dt>File size</dt><dd>{formatBytes(project.model.file_size_bytes)}</dd></div>
                <div><dt>Version</dt><dd>{project.model.version_number}</dd></div>
                <div><dt>Uploaded</dt><dd>{formatDate(project.model.uploaded_at)}</dd></div>
                <div><dt>Issues</dt><dd>{project.issue_count}</dd></div>
              </dl>
              <p className="model-note">The model file is private and can only be downloaded by its owner.</p>
            </aside>
          </section>
        )}
      </main>
    </div>
  )
}
