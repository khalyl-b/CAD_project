import { useCallback, useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { getDesign, saveDesign } from '../api/designsApi'
import { getApiErrorMessage } from '../api/errors'
import { replaceModel, uploadModel } from '../api/modelsApi'
import { getProject } from '../api/projectsApi'
import { AppHeader } from '../components/AppHeader'
import { BooleanTools } from '../components/design/BooleanTools'
import { DesignInspector } from '../components/design/DesignInspector'
import { DesignPartList } from '../components/design/DesignPartList'
import { DesignToolbar } from '../components/design/DesignToolbar'
import { DesignViewport } from '../components/design/DesignViewport'
import { useDesignStore } from '../stores/designStore'
import type { BooleanOperation, PrimitiveType } from '../types/design'
import { downloadBlob, exportDesignToGlb } from '../utils/designExport'

function safeFilename(value: string): string {
  const cleaned = value
    .trim()
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return cleaned || 'collabcad-design'
}

export function DesignPage() {
  const { projectId = '' } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [fitRequest, setFitRequest] = useState(0)
  const [pageError, setPageError] = useState<string | null>(null)
  const [isExporting, setIsExporting] = useState(false)
  const [isPublishing, setIsPublishing] = useState(false)

  const projectQuery = useQuery({
    queryKey: ['project', projectId],
    queryFn: () => getProject(projectId),
    enabled: Boolean(projectId),
  })
  const designQuery = useQuery({
    queryKey: ['project-design', projectId],
    queryFn: () => getDesign(projectId),
    enabled: Boolean(projectId),
  })

  const document = useDesignStore((state) => state.document)
  const revision = useDesignStore((state) => state.revision)
  const selectedNodeId = useDesignStore((state) => state.selectedNodeId)
  const past = useDesignStore((state) => state.past)
  const future = useDesignStore((state) => state.future)
  const dirty = useDesignStore((state) => state.dirty)
  const initialize = useDesignStore((state) => state.initialize)
  const addPrimitive = useDesignStore((state) => state.addPrimitive)
  const addBoolean = useDesignStore((state) => state.addBoolean)
  const updateNode = useDesignStore((state) => state.updateNode)
  const duplicateNode = useDesignStore((state) => state.duplicateNode)
  const deleteNode = useDesignStore((state) => state.deleteNode)
  const selectNode = useDesignStore((state) => state.selectNode)
  const undo = useDesignStore((state) => state.undo)
  const redo = useDesignStore((state) => state.redo)
  const markSaved = useDesignStore((state) => state.markSaved)

  useEffect(() => {
    if (designQuery.data && projectId) {
      initialize(projectId, designQuery.data.document, designQuery.data.revision)
    }
  }, [designQuery.data, initialize, projectId])

  const selectedNode = useMemo(
    () => document.nodes.find((node) => node.id === selectedNodeId) ?? null,
    [document.nodes, selectedNodeId],
  )

  const saveMutation = useMutation({
    mutationFn: ({ currentRevision, currentDocument }: { currentRevision: number; currentDocument: typeof document }) =>
      saveDesign(projectId, currentRevision, currentDocument),
    onSuccess: (response) => {
      markSaved(response.revision)
      setPageError(null)
      queryClient.setQueryData(['project-design', projectId], response)
    },
    onError: (error) => {
      setPageError(getApiErrorMessage(error, 'The design could not be saved.'))
    },
  })

  const saveCurrent = useCallback(async () => {
    const state = useDesignStore.getState()
    if (!state.dirty) return state.revision
    const response = await saveMutation.mutateAsync({
      currentRevision: state.revision,
      currentDocument: state.document,
    })
    return response.revision
  }, [saveMutation])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const isTyping = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA' || target?.tagName === 'SELECT'

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        void saveCurrent()
        return
      }
      if (isTyping) return
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !event.shiftKey) {
        event.preventDefault()
        undo()
      } else if (
        (event.ctrlKey || event.metaKey) &&
        (event.key.toLowerCase() === 'y' || (event.key.toLowerCase() === 'z' && event.shiftKey))
      ) {
        event.preventDefault()
        redo()
      } else if (event.key === 'Delete' && useDesignStore.getState().selectedNodeId) {
        deleteNode(useDesignStore.getState().selectedNodeId!)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [deleteNode, redo, saveCurrent, undo])

  const handleAdd = (type: PrimitiveType) => {
    if (!projectQuery.data) return
    addPrimitive(type, projectQuery.data.model_unit)
    setPageError(null)
  }

  const handleBoolean = (operation: BooleanOperation, leftId: string, rightId: string) => {
    const created = addBoolean(operation, leftId, rightId)
    if (!created) {
      setPageError('Choose two different solids for the operation.')
      return
    }
    setPageError(null)
  }

  const handleExport = async () => {
    setIsExporting(true)
    setPageError(null)
    try {
      const blob = await exportDesignToGlb(useDesignStore.getState().document)
      downloadBlob(blob, `${safeFilename(projectQuery.data?.name ?? 'collabcad-design')}.glb`)
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'The GLB could not be exported.')
    } finally {
      setIsExporting(false)
    }
  }

  const handlePublish = async () => {
    const project = projectQuery.data
    if (!project) return

    if (project.model) {
      const confirmed = window.confirm(
        'This project already has a review model. Publishing this design will replace that model and remove its existing issue markers because their positions belong to the old geometry. Continue?',
      )
      if (!confirmed) return
    }

    setIsPublishing(true)
    setPageError(null)
    try {
      await saveCurrent()
      const state = useDesignStore.getState()
      const blob = await exportDesignToGlb(state.document)
      const file = new File(
        [blob],
        `${safeFilename(project.name)}-design.glb`,
        { type: 'model/gltf-binary' },
      )
      if (project.model) {
        await replaceModel(projectId, file)
      } else {
        await uploadModel(projectId, file)
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['project', projectId] }),
        queryClient.invalidateQueries({ queryKey: ['projects'] }),
        queryClient.invalidateQueries({ queryKey: ['project-issues', projectId] }),
      ])
      navigate(`/projects/${projectId}`)
    } catch (error) {
      setPageError(getApiErrorMessage(error, error instanceof Error ? error.message : 'The design could not be published.'))
    } finally {
      setIsPublishing(false)
    }
  }

  if (projectQuery.isPending || designQuery.isPending) {
    return (
      <div className="app-shell">
        <AppHeader />
        <main className="page-content"><div className="panel-message">Opening Design Mode…</div></main>
      </div>
    )
  }

  if (projectQuery.isError || designQuery.isError || !projectQuery.data) {
    return (
      <div className="app-shell">
        <AppHeader />
        <main className="page-content">
          <Link className="back-link" to="/projects">← Back to projects</Link>
          <div className="form-error page-error">This design could not be loaded.</div>
        </main>
      </div>
    )
  }

  const project = projectQuery.data

  return (
    <div className="app-shell design-app-shell">
      <AppHeader />
      <main className="design-page">
        <section className="design-page-header">
          <div>
            <Link className="back-link" to={`/projects/${projectId}`}>← Review Mode</Link>
            <div className="design-title-line">
              <div>
                <p className="eyebrow">Design Mode</p>
                <h1>{project.name}</h1>
              </div>
              <span className="design-unit-pill">Working in {project.model_unit}</span>
            </div>
          </div>
          <p className="muted design-mode-description">
            Build solids from exact dimensions, combine or cut them, save the editable design, then publish a GLB into Review Mode.
          </p>
        </section>

        <DesignToolbar
          canUndo={past.length > 0}
          canRedo={future.length > 0}
          dirty={dirty}
          isSaving={saveMutation.isPending}
          isExporting={isExporting}
          isPublishing={isPublishing}
          hasNodes={document.nodes.length > 0}
          onAdd={handleAdd}
          onUndo={undo}
          onRedo={redo}
          onFit={() => setFitRequest((value) => value + 1)}
          onSave={() => void saveCurrent()}
          onExport={() => void handleExport()}
          onPublish={() => void handlePublish()}
        />

        {pageError ? <div className="form-error design-page-error">{pageError}</div> : null}

        <section className="design-workspace">
          <aside className="design-left-column">
            <DesignPartList
              document={document}
              selectedNodeId={selectedNodeId}
              onSelect={selectNode}
              onToggleVisible={(nodeId) =>
                updateNode(nodeId, (node) => ({ ...node, visible: !node.visible }))
              }
            />
            <BooleanTools
              document={document}
              selectedNodeId={selectedNodeId}
              onCreate={handleBoolean}
            />
          </aside>

          <DesignViewport
            document={document}
            selectedNodeId={selectedNodeId}
            fitRequest={fitRequest}
            onSelect={selectNode}
          />

          <aside className="design-right-column">
            <DesignInspector
              node={selectedNode}
              modelUnit={project.model_unit}
              onUpdate={(updater) => {
                if (selectedNodeId) updateNode(selectedNodeId, updater)
              }}
              onDuplicate={() => {
                if (selectedNodeId) duplicateNode(selectedNodeId)
              }}
              onDelete={() => {
                if (!selectedNodeId) return
                if (window.confirm(`Delete “${selectedNode?.name ?? 'this part'}”? Any operations that depend on it will also be removed.`)) {
                  deleteNode(selectedNodeId)
                }
              }}
            />
          </aside>
        </section>
      </main>
    </div>
  )
}
