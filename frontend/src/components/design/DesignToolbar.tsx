import type { PrimitiveType } from '../../types/design'

interface DesignToolbarProps {
  canUndo: boolean
  canRedo: boolean
  dirty: boolean
  isSaving: boolean
  isExporting: boolean
  isPublishing: boolean
  hasNodes: boolean
  onAdd: (type: PrimitiveType) => void
  onUndo: () => void
  onRedo: () => void
  onFit: () => void
  onSave: () => void
  onExport: () => void
  onPublish: () => void
}

export function DesignToolbar({
  canUndo,
  canRedo,
  dirty,
  isSaving,
  isExporting,
  isPublishing,
  hasNodes,
  onAdd,
  onUndo,
  onRedo,
  onFit,
  onSave,
  onExport,
  onPublish,
}: DesignToolbarProps) {
  return (
    <div className="design-toolbar">
      <div className="design-toolbar-group">
        <span className="design-toolbar-label">Add</span>
        <button type="button" onClick={() => onAdd('box')}>Box</button>
        <button type="button" onClick={() => onAdd('cylinder')}>Cylinder</button>
        <button type="button" onClick={() => onAdd('sphere')}>Sphere</button>
      </div>
      <div className="design-toolbar-group">
        <button type="button" disabled={!canUndo} onClick={onUndo}>Undo</button>
        <button type="button" disabled={!canRedo} onClick={onRedo}>Redo</button>
        <button type="button" disabled={!hasNodes} onClick={onFit}>Fit view</button>
      </div>
      <div className="design-toolbar-spacer" />
      <span className={`design-save-state ${dirty ? 'is-dirty' : ''}`}>
        {dirty ? 'Unsaved changes' : 'Saved'}
      </span>
      <button type="button" className="button button-secondary" disabled={isSaving || !dirty} onClick={onSave}>
        {isSaving ? 'Saving…' : 'Save'}
      </button>
      <button type="button" className="button button-secondary" disabled={!hasNodes || isExporting} onClick={onExport}>
        {isExporting ? 'Exporting…' : 'Download GLB'}
      </button>
      <button type="button" className="button button-primary" disabled={!hasNodes || isPublishing} onClick={onPublish}>
        {isPublishing ? 'Publishing…' : 'Publish to Review'}
      </button>
    </div>
  )
}
