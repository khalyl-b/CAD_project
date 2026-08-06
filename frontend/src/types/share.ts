import type { Issue } from './issue'
import type { ModelFile, ModelUnit } from './project'

export interface ShareLink {
  id: string
  project_id: string
  expires_at: string | null
  revoked_at: string | null
  created_at: string
  is_active: boolean
}

export interface CreatedShareLink extends ShareLink {
  token: string
  path: string
}

export interface SharedProjectSummary {
  id: string
  name: string
  description: string | null
  model_unit: ModelUnit
  unit_scale_to_metres: number
  created_at: string
  updated_at: string
}

export interface SharedProject {
  project: SharedProjectSummary
  model: ModelFile | null
  issues: Issue[]
  expires_at: string | null
}
