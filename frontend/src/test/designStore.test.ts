import { beforeEach, describe, expect, it } from 'vitest'

import { useDesignStore } from '../stores/designStore'

beforeEach(() => {
  useDesignStore.setState({
    projectId: null,
    document: { schema_version: 1, nodes: [] },
    revision: 0,
    selectedNodeId: null,
    past: [],
    future: [],
    dirty: false,
  })
})

describe('design store', () => {
  it('adds a primitive and supports undo and redo', () => {
    const store = useDesignStore.getState()
    store.initialize('project-1', { schema_version: 1, nodes: [] }, 0)
    useDesignStore.getState().addPrimitive('box', 'millimetres')
    expect(useDesignStore.getState().document.nodes).toHaveLength(1)

    useDesignStore.getState().undo()
    expect(useDesignStore.getState().document.nodes).toHaveLength(0)

    useDesignStore.getState().redo()
    expect(useDesignStore.getState().document.nodes).toHaveLength(1)
  })

  it('removes dependent boolean operations when a source is deleted', () => {
    useDesignStore.getState().initialize('project-1', { schema_version: 1, nodes: [] }, 0)
    const left = useDesignStore.getState().addPrimitive('box', 'millimetres')
    const right = useDesignStore.getState().addPrimitive('cylinder', 'millimetres')
    const result = useDesignStore.getState().addBoolean('difference', left, right)
    expect(result).not.toBeNull()
    expect(useDesignStore.getState().document.nodes).toHaveLength(3)

    useDesignStore.getState().deleteNode(right)
    expect(useDesignStore.getState().document.nodes.map((node) => node.id)).toEqual([left])
  })
})
