import { api } from './client'
import type { CreateProjectInput, Project, UpdateProjectInput } from '../types/project'

export async function listProjects(): Promise<Project[]> {
  const response = await api.get<Project[]>('/projects')
  return response.data
}

export async function createProject(input: CreateProjectInput): Promise<Project> {
  const response = await api.post<Project>('/projects', input)
  return response.data
}

export async function getProject(projectId: string): Promise<Project> {
  const response = await api.get<Project>(`/projects/${projectId}`)
  return response.data
}

export async function updateProject(
  projectId: string,
  input: UpdateProjectInput,
): Promise<Project> {
  const response = await api.patch<Project>(`/projects/${projectId}`, input)
  return response.data
}

export async function deleteProject(projectId: string): Promise<void> {
  await api.delete(`/projects/${projectId}`)
}
