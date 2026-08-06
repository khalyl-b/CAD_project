import type { VectorValues } from './viewer'

export type IssueStatus = 'open' | 'in_review' | 'resolved'
export type IssuePriority = 'low' | 'medium' | 'high' | 'critical'

export interface CameraState {
  position: [number, number, number]
  target: [number, number, number]
}

export interface Issue {
  id: string
  project_id: string
  model_file_id: string
  author_id?: string
  title: string
  description: string | null
  status: IssueStatus
  priority: IssuePriority
  component_path: string | null
  component_name: string | null
  position: VectorValues
  normal: VectorValues | null
  camera: CameraState | null
  created_at: string
  updated_at: string
  resolved_at: string | null
}

export interface IssuePlacement {
  componentPath: string | null
  componentName: string | null
  position: VectorValues
  normal: VectorValues | null
  camera: CameraState
}

export interface CreateIssueInput {
  model_file_id: string
  title: string
  description?: string
  priority: IssuePriority
  component_path: string | null
  component_name: string | null
  position: VectorValues
  normal: VectorValues | null
  camera: CameraState
}

export interface UpdateIssueInput {
  title?: string
  description?: string | null
  status?: IssueStatus
  priority?: IssuePriority
}
