import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ViewerErrorBoundaryProps {
  children: ReactNode
  resetKey: string
}

interface ViewerErrorBoundaryState {
  error: Error | null
}

export class ViewerErrorBoundary extends Component<
  ViewerErrorBoundaryProps,
  ViewerErrorBoundaryState
> {
  state: ViewerErrorBoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): ViewerErrorBoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('The 3D model could not be rendered.', error, info)
  }

  componentDidUpdate(previousProps: ViewerErrorBoundaryProps) {
    if (previousProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null })
    }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="viewer-failure" role="alert">
          <div className="viewer-failure-mark">!</div>
          <h2>The model could not be displayed</h2>
          <p>
            The file may be damaged or may contain data that this browser cannot read. Try a
            different GLB or glTF file.
          </p>
          <details>
            <summary>Technical detail</summary>
            <code>{this.state.error.message}</code>
          </details>
        </div>
      )
    }

    return this.props.children
  }
}
