import { useEffect, useState } from 'react'

import type { BooleanOperation, DesignDocument } from '../../types/design'

interface BooleanToolsProps {
  document: DesignDocument
  selectedNodeId: string | null
  onCreate: (operation: BooleanOperation, leftId: string, rightId: string) => void
}

export function BooleanTools({ document, selectedNodeId, onCreate }: BooleanToolsProps) {
  const [leftId, setLeftId] = useState('')
  const [rightId, setRightId] = useState('')

  useEffect(() => {
    if (selectedNodeId && document.nodes.some((node) => node.id === selectedNodeId)) {
      setLeftId(selectedNodeId)
    }
  }, [document.nodes, selectedNodeId])

  useEffect(() => {
    if (!rightId || !document.nodes.some((node) => node.id === rightId)) {
      const alternative = document.nodes.find((node) => node.id !== leftId)
      setRightId(alternative?.id ?? '')
    }
  }, [document.nodes, leftId, rightId])

  const canCombine = Boolean(leftId && rightId && leftId !== rightId)

  return (
    <section className="design-panel boolean-tools-panel">
      <p className="eyebrow">Solid operations</p>
      <h2>Join or cut</h2>
      <p className="muted small-copy">
        Choose two solids. Join combines them; Cut removes B from A.
      </p>
      <label>
        A
        <select value={leftId} onChange={(event) => setLeftId(event.target.value)}>
          <option value="">Choose a solid</option>
          {document.nodes.map((node) => <option key={node.id} value={node.id}>{node.name}</option>)}
        </select>
      </label>
      <label>
        B
        <select value={rightId} onChange={(event) => setRightId(event.target.value)}>
          <option value="">Choose a solid</option>
          {document.nodes.map((node) => <option key={node.id} value={node.id}>{node.name}</option>)}
        </select>
      </label>
      <div className="boolean-action-row">
        <button
          type="button"
          className="button button-secondary"
          disabled={!canCombine}
          onClick={() => onCreate('union', leftId, rightId)}
        >
          Join A + B
        </button>
        <button
          type="button"
          className="button button-secondary"
          disabled={!canCombine}
          onClick={() => onCreate('difference', leftId, rightId)}
        >
          Cut B from A
        </button>
      </div>
    </section>
  )
}
