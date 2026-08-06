import { fireEvent, render, screen } from '@testing-library/react'
import { vi } from 'vitest'

import { IssueSidebar } from '../components/issues/IssueSidebar'
import type { Issue } from '../types/issue'

const issues: Issue[] = [
  {
    id: 'issue-one',
    project_id: 'project-one',
    model_file_id: 'model-one',
    author_id: 'user-one',
    title: 'Connector clearance',
    description: 'Increase the gap.',
    status: 'open',
    priority: 'high',
    component_path: '/Assembly/Connector[0]',
    component_name: 'Connector',
    position: { x: 1, y: 2, z: 3 },
    normal: { x: 0, y: 1, z: 0 },
    camera: { position: [4, 3, 6], target: [0, 0, 0] },
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    resolved_at: null,
  },
  {
    id: 'issue-two',
    project_id: 'project-one',
    model_file_id: 'model-one',
    author_id: 'user-one',
    title: 'Fastener access',
    description: null,
    status: 'resolved',
    priority: 'low',
    component_path: '/Assembly/Lid[1]',
    component_name: 'Lid',
    position: { x: 0, y: 0, z: 0 },
    normal: null,
    camera: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    resolved_at: new Date().toISOString(),
  },
]

describe('IssueSidebar', () => {
  it('filters issues and selects an issue card', () => {
    const onSelectIssue = vi.fn()
    render(
      <IssueSidebar
        issues={issues}
        selectedIssueId={null}
        isLoading={false}
        isUpdating={false}
        onSelectIssue={onSelectIssue}
        onCloseIssue={vi.fn()}
        onUpdateIssue={vi.fn()}
        onDeleteIssue={vi.fn()}
      />,
    )

    fireEvent.change(screen.getByLabelText('Search issues'), {
      target: { value: 'Fastener' },
    })

    expect(screen.queryByText('Connector clearance')).not.toBeInTheDocument()
    fireEvent.click(screen.getByText('Fastener access'))
    expect(onSelectIssue).toHaveBeenCalledWith('issue-two')
  })

  it('edits the selected issue', () => {
    const onUpdateIssue = vi.fn()
    render(
      <IssueSidebar
        issues={issues}
        selectedIssueId="issue-one"
        isLoading={false}
        isUpdating={false}
        onSelectIssue={vi.fn()}
        onCloseIssue={vi.fn()}
        onUpdateIssue={onUpdateIssue}
        onDeleteIssue={vi.fn()}
      />,
    )

    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'resolved' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    expect(onUpdateIssue).toHaveBeenCalledWith(
      'issue-one',
      expect.objectContaining({ status: 'resolved' }),
    )
  })


  it('shows issue details without edit or delete controls in read-only mode', () => {
    render(
      <IssueSidebar
        issues={issues}
        selectedIssueId="issue-one"
        isLoading={false}
        readOnly
        onSelectIssue={vi.fn()}
        onCloseIssue={vi.fn()}
      />,
    )

    expect(screen.getByText('Connector clearance')).toBeInTheDocument()
    expect(screen.getByText('Increase the gap.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()
  })
})
