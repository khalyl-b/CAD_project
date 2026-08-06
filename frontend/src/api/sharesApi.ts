import { api } from './client'
import type { CreatedShareLink, ShareLink, SharedProject } from '../types/share'

export async function listShareLinks(projectId: string): Promise<ShareLink[]> {
  const response = await api.get<ShareLink[]>(`/projects/${projectId}/share-links`)
  return response.data
}

export async function createShareLink(
  projectId: string,
  expiresAt: string | null,
): Promise<CreatedShareLink> {
  const response = await api.post<CreatedShareLink>(`/projects/${projectId}/share-links`, {
    expires_at: expiresAt,
  })
  return response.data
}

export async function revokeShareLink(shareLinkId: string): Promise<void> {
  await api.delete(`/share-links/${shareLinkId}`)
}

export async function getSharedProject(token: string): Promise<SharedProject> {
  const response = await api.get<SharedProject>(`/shared/${token}`)
  return response.data
}

export async function getSharedModelFileBlob(token: string): Promise<Blob> {
  const response = await api.get<Blob>(`/shared/${token}/model`, {
    responseType: 'blob',
    timeout: 120_000,
  })
  return response.data
}

export function buildShareUrl(path: string): string {
  return new URL(path, window.location.origin).toString()
}
