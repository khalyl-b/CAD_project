import { describe, expect, it } from 'vitest'

import type { DesignDocument } from '../types/design'
import { getConsumedNodeIds, getTopLevelNodes } from '../utils/designGraph'

const document: DesignDocument = {
  schema_version: 1,
  nodes: [
    {
      id: 'box-a',
      name: 'Box A',
      node_type: 'primitive',
      primitive_type: 'box',
      parameters: { width: 10, height: 10, depth: 10 },
      transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
      color: '#4f7cff',
      visible: true,
    },
    {
      id: 'box-b',
      name: 'Box B',
      node_type: 'primitive',
      primitive_type: 'box',
      parameters: { width: 5, height: 5, depth: 5 },
      transform: { position: [2, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
      color: '#36b37e',
      visible: true,
    },
    {
      id: 'joined',
      name: 'Joined',
      node_type: 'boolean',
      operation: 'union',
      left_id: 'box-a',
      right_id: 'box-b',
      parameters: {},
      transform: { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1] },
      color: '#4f7cff',
      visible: true,
    },
  ],
}

describe('design graph', () => {
  it('marks boolean inputs as consumed', () => {
    expect([...getConsumedNodeIds(document)].sort()).toEqual(['box-a', 'box-b'])
  })

  it('renders only the final operation as a top-level solid', () => {
    expect(getTopLevelNodes(document).map((node) => node.id)).toEqual(['joined'])
  })
})
