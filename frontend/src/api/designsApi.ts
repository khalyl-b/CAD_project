import { api } from './client'
import type { DesignDocument, DesignResponse } from '../types/design'

export async function getDesign(projectId: string): Promise<DesignResponse> {
  const response = await api.get<DesignResponse>(`/projects/${projectId}/design`)
  return response.data
}

export async function saveDesign(
  projectId: string,
  expectedRevision: number,
  document: DesignDocument,
): Promise<DesignResponse> {
  const response = await api.put<DesignResponse>(`/projects/${projectId}/design`, {
    expected_revision: expectedRevision,
    document,
  })
  return response.data
}
