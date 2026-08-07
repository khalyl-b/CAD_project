export type Vec3Tuple = [number, number, number]
export type PrimitiveType = 'box' | 'cylinder' | 'sphere'
export type BooleanOperation = 'union' | 'difference'

export interface DesignTransform {
  position: Vec3Tuple
  rotation: Vec3Tuple
  scale: Vec3Tuple
}

export interface DesignNodeBase {
  id: string
  name: string
  transform: DesignTransform
  color: string
  visible: boolean
}

export interface PrimitiveNode extends DesignNodeBase {
  node_type: 'primitive'
  primitive_type: PrimitiveType
  parameters: Record<string, number>
  operation?: never
  left_id?: never
  right_id?: never
}

export interface BooleanNode extends DesignNodeBase {
  node_type: 'boolean'
  operation: BooleanOperation
  left_id: string
  right_id: string
  primitive_type?: never
  parameters: Record<string, never>
}

export type DesignNode = PrimitiveNode | BooleanNode

export interface DesignDocument {
  schema_version: 1
  nodes: DesignNode[]
}

export interface DesignResponse {
  project_id: string
  revision: number
  document: DesignDocument
  updated_at: string | null
}

export interface DesignSaveInput {
  expected_revision: number
  document: DesignDocument
}
