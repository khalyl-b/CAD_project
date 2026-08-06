import { Link } from 'react-router-dom'

import type { Project } from '../../types/project'
import { formatDate } from '../../utils/format'

interface ProjectCardProps {
  project: Project
}

export function ProjectCard({ project }: ProjectCardProps) {
  return (
    <article className="project-card">
      <div className="project-card-topline">
        <span className={`status-pill ${project.model ? 'status-ready' : 'status-empty'}`}>
          {project.model ? 'Model uploaded' : 'No model yet'}
        </span>
        <span className="project-date">Created {formatDate(project.created_at)}</span>
      </div>
      <h2>{project.name}</h2>
      <p>{project.description || 'No description has been added.'}</p>
      <div className="project-card-footer">
        <span>{project.issue_count} issues</span>
        <Link className="button button-primary button-link" to={`/projects/${project.id}`}>
          Open project
        </Link>
      </div>
    </article>
  )
}
