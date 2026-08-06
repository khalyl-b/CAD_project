import { api } from './client'
import type { CreateIssueInput, Issue, UpdateIssueInput } from '../types/issue'

export async function listProjectIssues(projectId: string): Promise<Issue[]> {
  const response = await api.get<Issue[]>(`/projects/${projectId}/issues`)
  return response.data
}

export async function createProjectIssue(
  projectId: string,
  input: CreateIssueInput,
): Promise<Issue> {
  const response = await api.post<Issue>(`/projects/${projectId}/issues`, input)
  return response.data
}

export async function updateIssue(issueId: string, input: UpdateIssueInput): Promise<Issue> {
  const response = await api.patch<Issue>(`/issues/${issueId}`, input)
  return response.data
}

export async function deleteIssue(issueId: string): Promise<void> {
  await api.delete(`/issues/${issueId}`)
}
