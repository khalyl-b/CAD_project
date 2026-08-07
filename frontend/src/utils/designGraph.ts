import type { DesignDocument, DesignNode } from '../types/design'

export function getConsumedNodeIds(document: DesignDocument): Set<string> {
  const consumed = new Set<string>()
  for (const node of document.nodes) {
    if (node.node_type === 'boolean') {
      consumed.add(node.left_id)
      consumed.add(node.right_id)
    }
  }
  return consumed
}

export function getTopLevelNodes(document: DesignDocument): DesignNode[] {
  const consumed = getConsumedNodeIds(document)
  return document.nodes.filter((node) => !consumed.has(node.id))
}

export function getNodeDependents(document: DesignDocument, nodeId: string): string[] {
  return document.nodes
    .filter(
      (node) =>
        node.node_type === 'boolean' && (node.left_id === nodeId || node.right_id === nodeId),
    )
    .map((node) => node.id)
}

export function nodeKindLabel(node: DesignNode): string {
  if (node.node_type === 'boolean') {
    return node.operation === 'union' ? 'Joined solid' : 'Cut solid'
  }
  if (node.primitive_type === 'box') return 'Box'
  if (node.primitive_type === 'cylinder') return 'Cylinder'
  return 'Sphere'
}
