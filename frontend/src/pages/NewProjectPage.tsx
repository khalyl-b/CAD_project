import { FormEvent, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from 'react-router-dom'

import { getApiErrorMessage } from '../api/errors'
import { createProject } from '../api/projectsApi'
import { AppHeader } from '../components/AppHeader'
import type { ModelUnit } from '../types/project'

export function NewProjectPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [modelUnit, setModelUnit] = useState<ModelUnit>('millimetres')
  const [error, setError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: createProject,
    onSuccess: async (project) => {
      await queryClient.invalidateQueries({ queryKey: ['projects'] })
      navigate(`/projects/${project.id}`)
    },
    onError: (requestError) => {
      setError(getApiErrorMessage(requestError, 'The project could not be created.'))
    },
  })

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError(null)
    mutation.mutate({ name, description: description || undefined, model_unit: modelUnit })
  }

  return (
    <div className="app-shell">
      <AppHeader />
      <main className="narrow-page">
        <Link className="back-link" to="/projects">← Back to projects</Link>
        <section className="form-card">
          <p className="eyebrow">New project</p>
          <h1>Create a review project</h1>
          <p className="muted">Give the model review a clear name and an optional description.</p>

          <form className="auth-form" onSubmit={submit}>
            <label>
              Project name
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                maxLength={160}
                placeholder="PCB Enclosure Review"
                autoFocus
              />
            </label>
            <label>
              Description <span className="optional-label">Optional</span>
              <textarea
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={4000}
                rows={5}
                placeholder="Review of enclosure revision three"
              />
            </label>
            <label>
              Model units
              <select
                value={modelUnit}
                onChange={(event) => setModelUnit(event.target.value as ModelUnit)}
              >
                <option value="millimetres">Millimetres (mm)</option>
                <option value="centimetres">Centimetres (cm)</option>
                <option value="metres">Metres (m)</option>
                <option value="inches">Inches (in)</option>
              </select>
              <span className="field-help">Choose the units used when the model was exported.</span>
            </label>
            {error && <div className="form-error" role="alert">{error}</div>}
            <div className="form-actions">
              <Link className="button button-secondary button-link" to="/projects">Cancel</Link>
              <button className="button button-primary" type="submit" disabled={mutation.isPending}>
                {mutation.isPending ? 'Creating…' : 'Create project'}
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  )
}
