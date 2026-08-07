import type { DesignDocument } from '../../types/design'
import { getConsumedNodeIds, nodeKindLabel } from '../../utils/designGraph'

interface DesignPartListProps {
  document: DesignDocument
  selectedNodeId: string | null
  onSelect: (nodeId: string) => void
  onToggleVisible: (nodeId: string) => void
}

export function DesignPartList({
  document,
  selectedNodeId,
  onSelect,
  onToggleVisible,
}: DesignPartListProps) {
  const consumed = getConsumedNodeIds(document)

  return (
    <section className="design-panel design-tree-panel">
      <div className="design-panel-heading">
        <div>
          <p className="eyebrow">Design tree</p>
          <h2>Parts & operations</h2>
        </div>
        <span className="design-count">{document.nodes.length}</span>
      </div>

      {document.nodes.length === 0 ? (
        <p className="muted design-panel-empty">No parts yet.</p>
      ) : (
        <div className="design-node-list">
          {document.nodes.map((node) => (
            <div
              className={`design-node-row ${selectedNodeId === node.id ? 'is-selected' : ''}`}
              key={node.id}
            >
              <button
                className="design-node-main"
                type="button"
                onClick={() => onSelect(node.id)}
                title={node.name}
              >
                <span className="design-node-icon" aria-hidden="true">
                  {node.node_type === 'boolean' ? (node.operation === 'union' ? '∪' : '−') : '◆'}
                </span>
                <span className="design-node-copy">
                  <strong>{node.name}</strong>
                  <small>
                    {nodeKindLabel(node)}{consumed.has(node.id) ? ' · source' : ''}
                  </small>
                </span>
              </button>
              <button
                className="design-node-visibility"
                type="button"
                onClick={() => onToggleVisible(node.id)}
                aria-label={node.visible ? `Hide ${node.name}` : `Show ${node.name}`}
                title={node.visible ? 'Hide' : 'Show'}
              >
                {node.visible ? '◉' : '○'}
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
