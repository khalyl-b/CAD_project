export interface VectorValues {
  x: number
  y: number
  z: number
}

export interface ModelBounds {
  radius: number
  size: VectorValues
  groundY: number
}

export interface ModelSelection {
  path: string
  name: string
  type: string
  visible: boolean
  position: VectorValues
  rotationDegrees: VectorValues
  scale: VectorValues
  materialName: string
  vertexCount: number
  triangleCount: number
}

export interface ComponentTreeNode {
  id: string
  name: string
  path: string
  type: string
  children: ComponentTreeNode[]
}

export type ViewerMode = 'navigate' | 'place-issue' | 'measure'

export interface ModelPointHit {
  componentPath: string | null
  componentName: string | null
  position: VectorValues
  normal: VectorValues | null
}

export interface MeasurementPoint extends ModelPointHit {
  id: string
}

export interface SelectionCommand {
  path: string
  requestId: number
}

export interface FitSelectionCommand {
  path: string
  requestId: number
}

export interface ObjectBounds {
  centre: VectorValues
  radius: number
}
