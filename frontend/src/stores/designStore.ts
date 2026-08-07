import { create } from 'zustand'

import type {
  BooleanOperation,
  DesignDocument,
  DesignNode,
  PrimitiveNode,
  PrimitiveType,
} from '../types/design'

const MAX_HISTORY = 60

function cloneDocument(document: DesignDocument): DesignDocument {
  return JSON.parse(JSON.stringify(document)) as DesignDocument
}

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function unitDefaultLength(unit: string): number {
  switch (unit) {
    case 'metres':
      return 0.04
    case 'centimetres':
      return 4
    case 'inches':
      return 1.5
    default:
      return 40
  }
}

function defaultPrimitive(
  type: PrimitiveType,
  unit: string,
  index: number,
): PrimitiveNode {
  const base = unitDefaultLength(unit)
  const offset = index * base * 0.35
  const common = {
    id: createId(type),
    name: `${type[0].toUpperCase()}${type.slice(1)} ${index + 1}`,
    node_type: 'primitive' as const,
    primitive_type: type,
    transform: {
      position: [offset, 0, 0] as [number, number, number],
      rotation: [0, 0, 0] as [number, number, number],
      scale: [1, 1, 1] as [number, number, number],
    },
    color: type === 'box' ? '#4f7cff' : type === 'cylinder' ? '#36b37e' : '#a56eff',
    visible: true,
  }

  if (type === 'box') {
    return {
      ...common,
      parameters: { width: base * 2.5, height: base * 1.5, depth: base },
    }
  }
  if (type === 'cylinder') {
    return {
      ...common,
      parameters: { radius: base * 0.45, height: base * 1.5, segments: 48 },
    }
  }
  return {
    ...common,
    parameters: { radius: base * 0.65, segments: 48 },
  }
}

interface DesignEditorState {
  projectId: string | null
  document: DesignDocument
  revision: number
  selectedNodeId: string | null
  past: DesignDocument[]
  future: DesignDocument[]
  dirty: boolean
  initialize: (projectId: string, document: DesignDocument, revision: number) => void
  addPrimitive: (type: PrimitiveType, modelUnit: string) => string
  addBoolean: (operation: BooleanOperation, leftId: string, rightId: string) => string | null
  updateNode: (nodeId: string, updater: (node: DesignNode) => DesignNode) => void
  duplicateNode: (nodeId: string) => string | null
  deleteNode: (nodeId: string) => void
  selectNode: (nodeId: string | null) => void
  undo: () => void
  redo: () => void
  markSaved: (revision: number) => void
}

function commit(
  state: DesignEditorState,
  nextDocument: DesignDocument,
  selectedNodeId = state.selectedNodeId,
) {
  return {
    document: nextDocument,
    selectedNodeId,
    past: [...state.past.slice(-(MAX_HISTORY - 1)), cloneDocument(state.document)],
    future: [],
    dirty: true,
  }
}

export const useDesignStore = create<DesignEditorState>((set, get) => ({
  projectId: null,
  document: { schema_version: 1, nodes: [] },
  revision: 0,
  selectedNodeId: null,
  past: [],
  future: [],
  dirty: false,

  initialize: (projectId, document, revision) => {
    if (get().projectId === projectId) return
    set({
      projectId,
      document: cloneDocument(document),
      revision,
      selectedNodeId: document.nodes[0]?.id ?? null,
      past: [],
      future: [],
      dirty: false,
    })
  },

  addPrimitive: (type, modelUnit) => {
    const state = get()
    const node = defaultPrimitive(type, modelUnit, state.document.nodes.length)
    const nextDocument = cloneDocument(state.document)
    nextDocument.nodes.push(node)
    set(commit(state, nextDocument, node.id))
    return node.id
  },

  addBoolean: (operation, leftId, rightId) => {
    const state = get()
    if (leftId === rightId) return null
    const left = state.document.nodes.find((node) => node.id === leftId)
    const right = state.document.nodes.find((node) => node.id === rightId)
    if (!left || !right) return null

    const id = createId(operation)
    const node: DesignNode = {
      id,
      name: operation === 'union' ? `Join ${left.name} + ${right.name}` : `Cut ${right.name} from ${left.name}`,
      node_type: 'boolean',
      operation,
      left_id: leftId,
      right_id: rightId,
      parameters: {},
      transform: {
        position: [0, 0, 0],
        rotation: [0, 0, 0],
        scale: [1, 1, 1],
      },
      color: left.color,
      visible: true,
    }
    const nextDocument = cloneDocument(state.document)
    nextDocument.nodes.push(node)
    set(commit(state, nextDocument, id))
    return id
  },

  updateNode: (nodeId, updater) => {
    const state = get()
    const index = state.document.nodes.findIndex((node) => node.id === nodeId)
    if (index < 0) return
    const nextDocument = cloneDocument(state.document)
    nextDocument.nodes[index] = updater(nextDocument.nodes[index])
    set(commit(state, nextDocument))
  },

  duplicateNode: (nodeId) => {
    const state = get()
    const source = state.document.nodes.find((node) => node.id === nodeId)
    if (!source) return null
    const duplicate = cloneDocument({ schema_version: 1, nodes: [source] }).nodes[0]
    const id = createId(source.node_type === 'primitive' ? source.primitive_type : source.operation)
    duplicate.id = id
    duplicate.name = `${source.name} copy`
    duplicate.transform.position = [
      duplicate.transform.position[0] + 10,
      duplicate.transform.position[1] + 10,
      duplicate.transform.position[2],
    ]
    const nextDocument = cloneDocument(state.document)
    nextDocument.nodes.push(duplicate)
    set(commit(state, nextDocument, id))
    return id
  },

  deleteNode: (nodeId) => {
    const state = get()
    const toDelete = new Set([nodeId])
    let changed = true
    while (changed) {
      changed = false
      for (const node of state.document.nodes) {
        if (
          node.node_type === 'boolean' &&
          !toDelete.has(node.id) &&
          (toDelete.has(node.left_id) || toDelete.has(node.right_id))
        ) {
          toDelete.add(node.id)
          changed = true
        }
      }
    }
    const nextDocument = cloneDocument(state.document)
    nextDocument.nodes = nextDocument.nodes.filter((node) => !toDelete.has(node.id))
    const nextSelection = toDelete.has(state.selectedNodeId ?? '')
      ? nextDocument.nodes[0]?.id ?? null
      : state.selectedNodeId
    set(commit(state, nextDocument, nextSelection))
  },

  selectNode: (selectedNodeId) => set({ selectedNodeId }),

  undo: () => {
    const state = get()
    const previous = state.past.at(-1)
    if (!previous) return
    set({
      document: cloneDocument(previous),
      past: state.past.slice(0, -1),
      future: [cloneDocument(state.document), ...state.future].slice(0, MAX_HISTORY),
      selectedNodeId: previous.nodes.some((node) => node.id === state.selectedNodeId)
        ? state.selectedNodeId
        : previous.nodes[0]?.id ?? null,
      dirty: true,
    })
  },

  redo: () => {
    const state = get()
    const next = state.future[0]
    if (!next) return
    set({
      document: cloneDocument(next),
      past: [...state.past.slice(-(MAX_HISTORY - 1)), cloneDocument(state.document)],
      future: state.future.slice(1),
      selectedNodeId: next.nodes.some((node) => node.id === state.selectedNodeId)
        ? state.selectedNodeId
        : next.nodes[0]?.id ?? null,
      dirty: true,
    })
  },

  markSaved: (revision) => set({ revision, dirty: false }),
}))
