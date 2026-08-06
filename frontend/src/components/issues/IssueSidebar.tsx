import { useEffect, useMemo, useState, type FormEvent } from 'react'

import type { Issue, IssuePriority, IssueStatus, UpdateIssueInput } from '../../types/issue'
import { formatRelativeTime } from '../../utils/format'
import { formatVector } from '../../utils/modelScene'

interface IssueSidebarProps {
  issues: Issue[]
  selectedIssueId: string | null
  isLoading: boolean
  isUpdating?: boolean
  readOnly?: boolean
  onSelectIssue: (issueId: string) => void
  onCloseIssue: () => void
  onUpdateIssue?: (issueId: string, changes: UpdateIssueInput) => void
  onDeleteIssue?: (issueId: string) => void
}

const statusLabels: Record<IssueStatus, string> = {
  open: 'Open',
  in_review: 'In review',
  resolved: 'Resolved',
}

const priorityLabels: Record<IssuePriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  critical: 'Critical',
}

function IssueEditor({
  issue,
  number,
  isUpdating,
  onClose,
  onSave,
  onDelete,
}: {
  issue: Issue
  number: number
  isUpdating: boolean
  onClose: () => void
  onSave: (changes: UpdateIssueInput) => void
  onDelete: () => void
}) {
  const [title, setTitle] = useState(issue.title)
  const [description, setDescription] = useState(issue.description ?? '')
  const [status, setStatus] = useState<IssueStatus>(issue.status)
  const [priority, setPriority] = useState<IssuePriority>(issue.priority)

  useEffect(() => {
    setTitle(issue.title)
    setDescription(issue.description ?? '')
    setStatus(issue.status)
    setPriority(issue.priority)
  }, [issue])

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!title.trim()) return
    onSave({
      title: title.trim(),
      description: description.trim() || null,
      status,
      priority,
    })
  }

  return (
    <section className="issue-editor" aria-labelledby="selected-issue-heading">
      <div className="issue-panel-heading">
        <div>
          <p className="eyebrow">Issue #{number}</p>
          <h2 id="selected-issue-heading">Issue details</h2>
        </div>
        <button className="icon-button" type="button" onClick={onClose} aria-label="Close issue details">
          ×
        </button>
      </div>

      <form className="issue-form issue-editor-form" onSubmit={save}>
        <label>
          Title
          <input
            required
            maxLength={220}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </label>

        <label>
          Description
          <textarea
            maxLength={8000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </label>

        <div className="two-field-row">
          <label>
            Status
            <select value={status} onChange={(event) => setStatus(event.target.value as IssueStatus)}>
              <option value="open">Open</option>
              <option value="in_review">In review</option>
              <option value="resolved">Resolved</option>
            </select>
          </label>

          <label>
            Priority
            <select
              value={priority}
              onChange={(event) => setPriority(event.target.value as IssuePriority)}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </label>
        </div>

        <dl className="metadata-list issue-location-list">
          <div><dt>Component</dt><dd>{issue.component_name || 'Unnamed component'}</dd></div>
          <div><dt>Position</dt><dd>{formatVector(issue.position)}</dd></div>
          <div><dt>Created</dt><dd>{formatRelativeTime(issue.created_at)}</dd></div>
        </dl>

        <div className="issue-form-actions issue-editor-actions">
          <button
            className="button button-danger"
            type="button"
            onClick={onDelete}
            disabled={isUpdating}
          >
            Delete
          </button>
          <button className="button button-primary" type="submit" disabled={isUpdating || !title.trim()}>
            {isUpdating ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </section>
  )
}

function ReadOnlyIssueDetails({
  issue,
  number,
  onClose,
}: {
  issue: Issue
  number: number
  onClose: () => void
}) {
  return (
    <section className="issue-editor read-only-issue" aria-labelledby="shared-issue-heading">
      <div className="issue-panel-heading">
        <div>
          <p className="eyebrow">Issue #{number}</p>
          <h2 id="shared-issue-heading">Issue details</h2>
        </div>
        <button className="icon-button" type="button" onClick={onClose} aria-label="Close issue details">
          ×
        </button>
      </div>

      <div className="read-only-issue-body">
        <h3>{issue.title}</h3>
        <p>{issue.description || 'No description was provided.'}</p>
        <div className="read-only-issue-badges">
          <span className={`issue-status-badge issue-status-${issue.status}`}>{statusLabels[issue.status]}</span>
          <span className={`priority-pill priority-${issue.priority}`}>{priorityLabels[issue.priority]} priority</span>
        </div>
        <dl className="metadata-list issue-location-list">
          <div><dt>Component</dt><dd>{issue.component_name || 'Unnamed component'}</dd></div>
          <div><dt>Position</dt><dd>{formatVector(issue.position)}</dd></div>
          <div><dt>Created</dt><dd>{formatRelativeTime(issue.created_at)}</dd></div>
        </dl>
      </div>
    </section>
  )
}

export function IssueSidebar({
  issues,
  selectedIssueId,
  isLoading,
  isUpdating = false,
  readOnly = false,
  onSelectIssue,
  onCloseIssue,
  onUpdateIssue,
  onDeleteIssue,
}: IssueSidebarProps) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | IssueStatus>('all')
  const [priorityFilter, setPriorityFilter] = useState<'all' | IssuePriority>('all')

  const selectedIssue = issues.find((issue) => issue.id === selectedIssueId) ?? null
  const selectedNumber = selectedIssue
    ? issues.findIndex((issue) => issue.id === selectedIssue.id) + 1
    : 0

  const filteredIssues = useMemo(() => {
    const query = search.trim().toLowerCase()
    return issues.filter((issue) => {
      const matchesSearch = !query || [issue.title, issue.description, issue.component_name]
        .filter(Boolean)
        .some((value) => value!.toLowerCase().includes(query))
      const matchesStatus = statusFilter === 'all' || issue.status === statusFilter
      const matchesPriority = priorityFilter === 'all' || issue.priority === priorityFilter
      return matchesSearch && matchesStatus && matchesPriority
    })
  }, [issues, priorityFilter, search, statusFilter])

  if (selectedIssue) {
    if (readOnly) {
      return (
        <ReadOnlyIssueDetails
          issue={selectedIssue}
          number={selectedNumber}
          onClose={onCloseIssue}
        />
      )
    }

    return (
      <IssueEditor
        issue={selectedIssue}
        number={selectedNumber}
        isUpdating={isUpdating}
        onClose={onCloseIssue}
        onSave={(changes) => onUpdateIssue?.(selectedIssue.id, changes)}
        onDelete={() => onDeleteIssue?.(selectedIssue.id)}
      />
    )
  }

  return (
    <section className="issue-sidebar" aria-labelledby="issue-list-heading">
      <div className="issue-list-heading">
        <div>
          <p className="eyebrow">Engineering issues</p>
          <h2 id="issue-list-heading">Issues <span>{issues.length}</span></h2>
        </div>
        {readOnly ? <span className="read-only-pill">View only</span> : null}
      </div>

      <div className="issue-filters">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search issues"
          aria-label="Search issues"
        />
        <div className="issue-filter-row">
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as 'all' | IssueStatus)}
            aria-label="Filter by status"
          >
            <option value="all">All statuses</option>
            <option value="open">Open</option>
            <option value="in_review">In review</option>
            <option value="resolved">Resolved</option>
          </select>
          <select
            value={priorityFilter}
            onChange={(event) => setPriorityFilter(event.target.value as 'all' | IssuePriority)}
            aria-label="Filter by priority"
          >
            <option value="all">All priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>
      </div>

      {isLoading ? <div className="issue-empty">Loading issues…</div> : null}

      {!isLoading && filteredIssues.length === 0 ? (
        <div className="issue-empty">
          <strong>{issues.length === 0 ? 'No issues yet' : 'No matching issues'}</strong>
          <p>
            {issues.length === 0
              ? (readOnly ? 'No issues have been added to this review.' : 'Use Add issue, then click a point on the model.')
              : 'Change the search or filters.'}
          </p>
        </div>
      ) : null}

      <div className="issue-card-list">
        {filteredIssues.map((issue) => {
          const number = issues.findIndex((candidate) => candidate.id === issue.id) + 1
          return (
            <button
              className="issue-card"
              type="button"
              key={issue.id}
              onClick={() => onSelectIssue(issue.id)}
            >
              <div className="issue-card-topline">
                <span className={`issue-number issue-status-${issue.status}`}>#{number}</span>
                <span className={`priority-pill priority-${issue.priority}`}>
                  {priorityLabels[issue.priority]}
                </span>
              </div>
              <strong>{issue.title}</strong>
              <span className="issue-component">{issue.component_name || 'Unnamed component'}</span>
              <span className="issue-card-meta">
                {statusLabels[issue.status]} · {formatRelativeTime(issue.created_at)}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
