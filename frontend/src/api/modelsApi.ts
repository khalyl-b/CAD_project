import { api } from './client'
import type { ModelFile } from '../types/project'

export async function uploadModel(projectId: string, file: File): Promise<ModelFile> {
  const data = new FormData()
  data.append('file', file)

  const response = await api.post<ModelFile>(`/projects/${projectId}/models`, data, {
    timeout: 120_000,
  })
  return response.data
}

export async function getModelFileBlob(modelId: string): Promise<Blob> {
  const response = await api.get<Blob>(`/models/${modelId}/file`, {
    responseType: 'blob',
    timeout: 120_000,
  })
  return response.data
}

export async function replaceModel(projectId: string, file: File): Promise<ModelFile> {
  const data = new FormData()
  data.append('file', file)

  const response = await api.put<ModelFile>(`/projects/${projectId}/models`, data, {
    timeout: 120_000,
  })
  return response.data
}
