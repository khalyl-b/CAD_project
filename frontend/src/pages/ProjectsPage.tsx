import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'

import { listProjects } from '../api/projectsApi'
import { AppHeader } from '../components/AppHeader'
import { ProjectCard } from '../components/projects/ProjectCard'

export function ProjectsPage() {
  const projectsQuery = useQuery({
    queryKey: ['projects'],
    queryFn: listProjects,
  })

  return (
    <div className="app-shell">
      <AppHeader />
      <main className="page-content">
        <section className="page-heading">
          <div>
            <p className="eyebrow">Workspace</p>
            <h1>Projects</h1>
            <p className="muted">Create a review project and add one 3D model.</p>
          </div>
          <Link className="button button-primary button-link" to="/projects/new">
            New project
          </Link>
        </section>

        {projectsQuery.isPending && <div className="panel-message">Loading projects…</div>}

        {projectsQuery.isError && (
          <div className="form-error page-error" role="alert">
            Projects could not be loaded. Refresh the page and try again.
          </div>
        )}

        {projectsQuery.data?.length === 0 && (
          <section className="empty-state">
            <div className="empty-icon" aria-hidden="true">3D</div>
            <h2>No projects yet</h2>
            <p>Create your first project, then upload a GLB or glTF engineering model.</p>
            <Link className="button button-primary button-link empty-action" to="/projects/new">
              Create first project
            </Link>
          </section>
        )}

        {projectsQuery.data && projectsQuery.data.length > 0 && (
          <section className="project-grid" aria-label="Your projects">
            {projectsQuery.data.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </section>
        )}
      </main>
    </div>
  )
}
