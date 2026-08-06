import { useMemo, useState } from 'react'

import type { ComponentTreeNode } from '../../types/viewer'
import { isComponentVisible } from '../../utils/modelScene'

interface ComponentTreeProps {
  nodes: ComponentTreeNode[]
  selectedPath: string | null
  hiddenPaths: Set<string>
  isolatedPath: string | null
  onSelect: (path: string) => void
  onHide: (path: string) => void
  onShow: (path: string) => void
  onIsolate: (path: string) => void
  onFit: (path: string) => void
}

interface TreeNodeProps extends Omit<ComponentTreeProps, 'nodes'> {
  node: ComponentTreeNode
  depth: number
}

function TreeNode({
  node,
  depth,
  selectedPath,
  hiddenPaths,
  isolatedPath,
  onSelect,
  onHide,
  onShow,
  onIsolate,
  onFit,
}: TreeNodeProps) {
  const [expanded, setExpanded] = useState(depth < 2)
  const hasChildren = node.children.length > 0
  const visible = isComponentVisible(node.path, hiddenPaths, isolatedPath)
  const selected = selectedPath === node.path
  const isolated = isolatedPath === node.path

  return (
    <li className="component-tree-item">
      <div
        className={`component-tree-row${selected ? ' is-selected' : ''}${visible ? '' : ' is-hidden'}`}
        style={{ paddingLeft: `${depth * 14 + 4}px` }}
      >
        <button
          className="component-tree-expand"
          type="button"
          aria-label={hasChildren ? `${expanded ? 'Collapse' : 'Expand'} ${node.name}` : `${node.name} has no children`}
          disabled={!hasChildren}
          onClick={() => setExpanded((value) => !value)}
        >
          {hasChildren ? (expanded ? '▾' : '▸') : '·'}
        </button>
        <button
          className="component-tree-name"
          type="button"
          aria-pressed={selected}
          title={`${node.name} (${node.type})`}
          onClick={() => onSelect(node.path)}
          onDoubleClick={() => onFit(node.path)}
        >
          {node.name}
        </button>
        <button
          className="component-tree-icon"
          type="button"
          aria-label={`${visible ? 'Hide' : 'Show'} ${node.name}`}
          title={visible ? 'Hide this part' : 'Show this part'}
          onClick={() => (visible ? onHide(node.path) : onShow(node.path))}
        >
          {visible ? '◉' : '○'}
        </button>
        <button
          className={`component-tree-icon${isolated ? ' is-active' : ''}`}
          type="button"
          aria-label={`Isolate ${node.name}`}
          title="Show only this part and its children"
          onClick={() => onIsolate(node.path)}
        >
          ◎
        </button>
      </div>

      {hasChildren && expanded ? (
        <ul className="component-tree-children">
          {node.children.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              depth={depth + 1}
              selectedPath={selectedPath}
              hiddenPaths={hiddenPaths}
              isolatedPath={isolatedPath}
              onSelect={onSelect}
              onHide={onHide}
              onShow={onShow}
              onIsolate={onIsolate}
              onFit={onFit}
            />
          ))}
        </ul>
      ) : null}
    </li>
  )
}

export function ComponentTree({ nodes, ...props }: ComponentTreeProps) {
  const componentCount = useMemo(() => {
    const count = (items: ComponentTreeNode[]): number =>
      items.reduce((total, item) => total + 1 + count(item.children), 0)
    return count(nodes)
  }, [nodes])

  return (
    <section className="component-tree-panel" aria-label="Model components">
      <div className="component-tree-heading">
        <div>
          <p className="eyebrow">Model parts</p>
          <h2>Components</h2>
        </div>
        <span>{componentCount}</span>
      </div>
      {nodes.length ? (
        <ul className="component-tree-root">
          {nodes.map((node) => (
            <TreeNode key={node.id} node={node} depth={0} {...props} />
          ))}
        </ul>
      ) : (
        <p className="muted compact-message">Reading model parts…</p>
      )}
      <p className="component-tree-tip">Double-click a part to fit it in view.</p>
    </section>
  )
}
