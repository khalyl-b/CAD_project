export interface ModelFile {
  id: string
  project_id: string
  original_filename: string
  mime_type: string
  file_size_bytes: number
  version_number: number
  uploaded_at: string
}

export interface Project {
  id: string
  name: string
  description: string | null
  created_at: string
  updated_at: string
  model: ModelFile | null
  issue_count: number
}

export interface CreateProjectInput {
  name: string
  description?: string
}
