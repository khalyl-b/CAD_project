import { Html, useProgress } from '@react-three/drei'

export function LoadingOverlay() {
  const { active, progress } = useProgress()
  const roundedProgress = Number.isFinite(progress) ? Math.round(progress) : 0

  return (
    <Html center>
      <div className="viewer-loading-card" role="status">
        <span className="viewer-spinner" aria-hidden="true" />
        <strong>Loading 3D model</strong>
        <span>{active ? `${roundedProgress}%` : 'Preparing scene…'}</span>
      </div>
    </Html>
  )
}
