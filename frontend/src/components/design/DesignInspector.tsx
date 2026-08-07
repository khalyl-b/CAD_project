import type { ChangeEvent } from 'react'

import type { DesignNode, Vec3Tuple } from '../../types/design'
import type { ModelUnit } from '../../types/project'
import { nodeKindLabel } from '../../utils/designGraph'

const UNIT_SYMBOL: Record<ModelUnit, string> = {
  millimetres: 'mm',
  centimetres: 'cm',
  metres: 'm',
  inches: 'in',
}

function NumberInput({
  value,
  step,
  min,
  onChange,
  ariaLabel,
}: {
  value: number
  step?: number
  min?: number
  onChange: (value: number) => void
  ariaLabel: string
}) {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const next = Number(event.target.value)
    if (!Number.isFinite(next)) return
    if (min !== undefined && next < min) return
    onChange(next)
  }

  return (
    <input
      type="number"
      value={value}
      step={step ?? 'any'}
      min={min}
      onChange={handleChange}
      aria-label={ariaLabel}
    />
  )
}

interface DesignInspectorProps {
  node: DesignNode | null
  modelUnit: ModelUnit
  onUpdate: (updater: (node: DesignNode) => DesignNode) => void
  onDuplicate: () => void
  onDelete: () => void
}

export function DesignInspector({
  node,
  modelUnit,
  onUpdate,
  onDuplicate,
  onDelete,
}: DesignInspectorProps) {
  if (!node) {
    return (
      <section className="design-panel design-inspector">
        <p className="eyebrow">Properties</p>
        <h2>No part selected</h2>
        <p className="muted">Select a part or operation to edit its exact values.</p>
      </section>
    )
  }

  const updateVector = (
    field: 'position' | 'rotation' | 'scale',
    axis: number,
    value: number,
  ) => {
    if (field === 'scale' && value < 0.000001) return
    onUpdate((current) => {
      const next = JSON.parse(JSON.stringify(current)) as DesignNode
      const vector = [...next.transform[field]] as Vec3Tuple
      vector[axis] = value
      next.transform[field] = vector
      return next
    })
  }

  const updateParameter = (key: string, value: number) => {
    if (value <= 0) return
    onUpdate((current) => {
      if (current.node_type !== 'primitive') return current
      return {
        ...current,
        parameters: { ...current.parameters, [key]: key === 'segments' ? Math.round(value) : value },
      }
    })
  }

  const symbol = UNIT_SYMBOL[modelUnit]

  return (
    <section className="design-panel design-inspector">
      <div className="design-panel-heading">
        <div>
          <p className="eyebrow">Properties</p>
          <h2>{nodeKindLabel(node)}</h2>
        </div>
      </div>

      <label>
        Name
        <input
          type="text"
          value={node.name}
          maxLength={120}
          onChange={(event) => {
            const value = event.target.value
            if (!value.trim()) return
            onUpdate((current) => ({ ...current, name: value }))
          }}
        />
      </label>

      <label className="design-color-field">
        Colour
        <span>
          <input
            type="color"
            value={node.color}
            onChange={(event) => onUpdate((current) => ({ ...current, color: event.target.value }))}
          />
          <code>{node.color}</code>
        </span>
      </label>

      {node.node_type === 'primitive' ? (
        <div className="design-property-group">
          <h3>Size ({symbol})</h3>
          {node.primitive_type === 'box' ? (
            <>
              <label>Width <NumberInput ariaLabel="Width" value={node.parameters.width} min={0.000001} onChange={(value) => updateParameter('width', value)} /></label>
              <label>Height <NumberInput ariaLabel="Height" value={node.parameters.height} min={0.000001} onChange={(value) => updateParameter('height', value)} /></label>
              <label>Depth <NumberInput ariaLabel="Depth" value={node.parameters.depth} min={0.000001} onChange={(value) => updateParameter('depth', value)} /></label>
            </>
          ) : null}
          {node.primitive_type === 'cylinder' ? (
            <>
              <label>Radius <NumberInput ariaLabel="Radius" value={node.parameters.radius} min={0.000001} onChange={(value) => updateParameter('radius', value)} /></label>
              <label>Height <NumberInput ariaLabel="Cylinder height" value={node.parameters.height} min={0.000001} onChange={(value) => updateParameter('height', value)} /></label>
              <label>Roundness <NumberInput ariaLabel="Cylinder segments" value={node.parameters.segments} step={1} min={8} onChange={(value) => updateParameter('segments', Math.min(128, value))} /></label>
            </>
          ) : null}
          {node.primitive_type === 'sphere' ? (
            <>
              <label>Radius <NumberInput ariaLabel="Sphere radius" value={node.parameters.radius} min={0.000001} onChange={(value) => updateParameter('radius', value)} /></label>
              <label>Roundness <NumberInput ariaLabel="Sphere segments" value={node.parameters.segments} step={1} min={8} onChange={(value) => updateParameter('segments', Math.min(128, value))} /></label>
            </>
          ) : null}
        </div>
      ) : (
        <div className="design-property-group boolean-definition">
          <h3>Operation</h3>
          <p><strong>{node.operation === 'union' ? 'Join' : 'Cut'}</strong></p>
          <p className="muted">A: {node.left_id}</p>
          <p className="muted">B: {node.right_id}</p>
        </div>
      )}

      <div className="design-property-group">
        <h3>Position ({symbol})</h3>
        <div className="xyz-grid">
          {(['X', 'Y', 'Z'] as const).map((axis, index) => (
            <label key={`position-${axis}`}>{axis}<NumberInput ariaLabel={`Position ${axis}`} value={node.transform.position[index]} onChange={(value) => updateVector('position', index, value)} /></label>
          ))}
        </div>
      </div>

      <div className="design-property-group">
        <h3>Rotation (degrees)</h3>
        <div className="xyz-grid">
          {(['X', 'Y', 'Z'] as const).map((axis, index) => (
            <label key={`rotation-${axis}`}>{axis}<NumberInput ariaLabel={`Rotation ${axis}`} value={node.transform.rotation[index]} onChange={(value) => updateVector('rotation', index, value)} /></label>
          ))}
        </div>
      </div>

      <div className="design-property-group">
        <h3>Scale</h3>
        <div className="xyz-grid">
          {(['X', 'Y', 'Z'] as const).map((axis, index) => (
            <label key={`scale-${axis}`}>{axis}<NumberInput ariaLabel={`Scale ${axis}`} value={node.transform.scale[index]} step={0.1} onChange={(value) => updateVector('scale', index, value)} /></label>
          ))}
        </div>
      </div>

      <label className="design-visible-toggle">
        <input
          type="checkbox"
          checked={node.visible}
          onChange={(event) => onUpdate((current) => ({ ...current, visible: event.target.checked }))}
        />
        Show this solid
      </label>

      <div className="design-inspector-actions">
        <button className="button button-secondary" type="button" onClick={onDuplicate}>Duplicate</button>
        <button className="button button-danger" type="button" onClick={onDelete}>Delete</button>
      </div>
    </section>
  )
}
