import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { getApiErrorMessage } from '../../api/errors'
import {
  buildShareUrl,
  createShareLink,
  listShareLinks,
  revokeShareLink,
} from '../../api/sharesApi'
import { formatDate } from '../../utils/format'

interface ShareProjectDialogProps {
  projectId: string
  projectName: string
  onClose: () => void
}

function toIsoDateTime(value: string): string | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

export function ShareProjectDialog({
  projectId,
  projectName,
  onClose,
}: ShareProjectDialogProps) {
  const queryClient = useQueryClient()
  const [expiresAt, setExpiresAt] = useState('')
  const [createdUrl, setCreatedUrl] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const shareLinksQuery = useQuery({
    queryKey: ['share-links', projectId],
    queryFn: () => listShareLinks(projectId),
  })

  const createMutation = useMutation({
    mutationFn: () => createShareLink(projectId, toIsoDateTime(expiresAt)),
    onSuccess: async (shareLink) => {
      setCreatedUrl(buildShareUrl(shareLink.path))
      setCopied(false)
      setError(null)
      await queryClient.invalidateQueries({ queryKey: ['share-links', projectId] })
    },
    onError: (requestError) => {
      setError(getApiErrorMessage(requestError, 'The share link could not be created.'))
    },
  })

  const revokeMutation = useMutation({
    mutationFn: (shareLinkId: string) => revokeShareLink(shareLinkId),
    onSuccess: async () => {
      setError(null)
      await queryClient.invalidateQueries({ queryKey: ['share-links', projectId] })
    },
    onError: (requestError) => {
      setError(getApiErrorMessage(requestError, 'The share link could not be revoked.'))
    },
  })

  const activeLinks = useMemo(
    () => (shareLinksQuery.data ?? []).filter((link) => link.is_active),
    [shareLinksQuery.data],
  )

  const copyCreatedLink = async () => {
    if (!createdUrl) return
    try {
      await navigator.clipboard.writeText(createdUrl)
      setCopied(true)
    } catch {
      setError('Copying failed. Select the link and copy it manually.')
    }
  }

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="share-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-dialog-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="share-dialog-heading">
          <div>
            <p className="eyebrow">Read-only access</p>
            <h2 id="share-dialog-title">Share {projectName}</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close sharing window">
            ×
          </button>
        </div>

        <p className="muted">
          Anyone with the link can inspect the model, view issues, isolate parts and take measurements.
          They cannot change the project.
        </p>

        <div className="share-create-row">
          <label>
            Expiry, optional
            <input
              type="datetime-local"
              value={expiresAt}
              min={new Date(Date.now() + 60_000).toISOString().slice(0, 16)}
              onChange={(event) => setExpiresAt(event.target.value)}
            />
          </label>
          <button
            className="button button-primary"
            type="button"
            disabled={createMutation.isPending}
            onClick={() => createMutation.mutate()}
          >
            {createMutation.isPending ? 'Creating…' : 'Create read-only link'}
          </button>
        </div>

        {error ? <div className="form-error">{error}</div> : null}

        {createdUrl ? (
          <div className="created-share-link" role="status">
            <strong>New link created</strong>
            <input value={createdUrl} readOnly aria-label="New share link" />
            <button className="button button-secondary" type="button" onClick={copyCreatedLink}>
              {copied ? 'Copied' : 'Copy link'}
            </button>
            <p>This is the only time the complete link is shown. Save it before closing.</p>
          </div>
        ) : null}

        <section className="share-link-list" aria-labelledby="active-share-links-heading">
          <div className="share-link-list-heading">
            <h3 id="active-share-links-heading">Active links</h3>
            <span>{activeLinks.length}</span>
          </div>

          {shareLinksQuery.isPending ? <p className="muted">Loading links…</p> : null}
          {shareLinksQuery.isError ? <p className="form-error">The current links could not be loaded.</p> : null}
          {!shareLinksQuery.isPending && !shareLinksQuery.isError && activeLinks.length === 0 ? (
            <p className="muted">No active links have been created.</p>
          ) : null}

          {activeLinks.map((link) => (
            <div className="share-link-row" key={link.id}>
              <div>
                <strong>Read-only link</strong>
                <span>
                  Created {formatDate(link.created_at)} · {link.expires_at ? `Expires ${formatDate(link.expires_at)}` : 'No expiry'}
                </span>
              </div>
              <button
                className="button button-danger button-small"
                type="button"
                disabled={revokeMutation.isPending}
                onClick={() => revokeMutation.mutate(link.id)}
              >
                Revoke
              </button>
            </div>
          ))}
        </section>
      </section>
    </div>
  )
}
