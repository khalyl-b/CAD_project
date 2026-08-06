import { useEffect, useState, type FormEvent } from 'react'

import type { IssuePlacement, IssuePriority } from '../../types/issue'
import { formatVector } from '../../utils/modelScene'

interface IssueFormValues {
  title: string
  description: string
  priority: IssuePriority
}

interface IssueFormProps {
  placement: IssuePlacement
  isSaving: boolean
  error: string | null
  onSubmit: (values: IssueFormValues) => void
  onCancel: () => void
}

export function IssueForm({
  placement,
  isSaving,
  error,
  onSubmit,
  onCancel,
}: IssueFormProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState<IssuePriority>('medium')

  useEffect(() => {
    setTitle('')
    setDescription('')
    setPriority('medium')
  }, [placement])

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const cleanedTitle = title.trim()
    if (!cleanedTitle) {
      return
    }
    onSubmit({
      title: cleanedTitle,
      description: description.trim(),
      priority,
    })
  }

  return (
    <section className="issue-create-panel" aria-labelledby="create-issue-heading">
      <div className="issue-panel-heading">
        <div>
          <p className="eyebrow">New model issue</p>
          <h2 id="create-issue-heading">Describe the problem</h2>
        </div>
        <button className="icon-button" type="button" onClick={onCancel} aria-label="Cancel issue">
          ×
        </button>
      </div>

      <div className="placement-summary">
        <div>
          <span>Component</span>
          <strong>{placement.componentName || 'Unnamed component'}</strong>
        </div>
        <div>
          <span>Point</span>
          <strong>{formatVector(placement.position)}</strong>
        </div>
      </div>

      <form className="issue-form" onSubmit={submit}>
        <label>
          Title
          <input
            autoFocus
            required
            maxLength={220}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="For example, insufficient connector clearance"
          />
        </label>

        <label>
          Description <span className="optional-label">Optional</span>
          <textarea
            maxLength={8000}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Explain what needs to change."
          />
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

        {error ? <div className="form-error">{error}</div> : null}

        <div className="issue-form-actions">
          <button className="button button-secondary" type="button" onClick={onCancel}>
            Cancel
          </button>
          <button className="button button-primary" type="submit" disabled={isSaving || !title.trim()}>
            {isSaving ? 'Creating…' : 'Create issue'}
          </button>
        </div>
      </form>
    </section>
  )
}
