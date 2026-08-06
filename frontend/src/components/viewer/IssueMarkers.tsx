import { Html } from '@react-three/drei'

import type { Issue } from '../../types/issue'

interface IssueMarkersProps {
  issues: Issue[]
  selectedIssueId: string | null
  onSelectIssue: (issueId: string) => void
}

export function IssueMarkers({ issues, selectedIssueId, onSelectIssue }: IssueMarkersProps) {
  return (
    <>
      {issues.map((issue, index) => (
        <Html
          key={issue.id}
          position={[issue.position.x, issue.position.y, issue.position.z]}
          center
          zIndexRange={[100, 0]}
        >
          <button
            type="button"
            className={`annotation-marker issue-status-${issue.status} ${selectedIssueId === issue.id ? 'is-selected' : ''}`}
            onClick={(event) => {
              event.stopPropagation()
              onSelectIssue(issue.id)
            }}
            title={issue.title}
            aria-label={`Open issue ${index + 1}: ${issue.title}`}
          >
            {index + 1}
          </button>
        </Html>
      ))}
    </>
  )
}
