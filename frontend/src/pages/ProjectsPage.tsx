import { AppHeader } from '../components/AppHeader'

export function ProjectsPage() {
  return (
    <div className="app-shell">
      <AppHeader />
      <main className="page-content">
        <section className="page-heading">
          <div>
            <p className="eyebrow">Workspace</p>
            <h1>Projects</h1>
            <p className="muted">Project creation and model uploads are scheduled for Day 2.</p>
          </div>
          <button className="button button-primary" type="button" disabled>
            New project
          </button>
        </section>

        <section className="empty-state">
          <div className="empty-icon" aria-hidden="true">3D</div>
          <h2>Authentication is working</h2>
          <p>
            This protected page is only available after registration or login. The project
            dashboard will be implemented next.
          </p>
        </section>
      </main>
    </div>
  )
}
