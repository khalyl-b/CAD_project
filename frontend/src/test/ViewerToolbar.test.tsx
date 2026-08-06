import { fireEvent, render, screen } from '@testing-library/react'
import { vi } from 'vitest'

import { ViewerToolbar } from '../components/viewer/ViewerToolbar'

function defaultProps() {
  return {
    showGrid: true,
    wireframe: false,
    viewerMode: 'navigate' as const,
    hasMeasurement: false,
    isolated: false,
    onToggleIssueMode: vi.fn(),
    onToggleMeasureMode: vi.fn(),
    onClearMeasurement: vi.fn(),
    onFitView: vi.fn(),
    onResetCamera: vi.fn(),
    onToggleGrid: vi.fn(),
    onToggleWireframe: vi.fn(),
    onShowAll: vi.fn(),
    onExitIsolation: vi.fn(),
    onFullscreen: vi.fn(),
  }
}

describe('ViewerToolbar', () => {
  it('runs camera, display, issue and measurement actions', () => {
    const props = defaultProps()

    render(<ViewerToolbar {...props} />)

    fireEvent.click(screen.getByRole('button', { name: 'Add issue' }))
    fireEvent.click(screen.getByRole('button', { name: 'Measure distance' }))
    fireEvent.click(screen.getByRole('button', { name: 'Fit view' }))
    fireEvent.click(screen.getByRole('button', { name: 'Reset camera' }))
    fireEvent.click(screen.getByRole('button', { name: 'Grid' }))
    fireEvent.click(screen.getByRole('button', { name: 'Wireframe' }))
    fireEvent.click(screen.getByRole('button', { name: 'Show all' }))
    fireEvent.click(screen.getByRole('button', { name: 'Fullscreen' }))

    expect(props.onToggleIssueMode).toHaveBeenCalledOnce()
    expect(props.onToggleMeasureMode).toHaveBeenCalledOnce()
    expect(props.onFitView).toHaveBeenCalledOnce()
    expect(props.onResetCamera).toHaveBeenCalledOnce()
    expect(props.onToggleGrid).toHaveBeenCalledOnce()
    expect(props.onToggleWireframe).toHaveBeenCalledOnce()
    expect(props.onShowAll).toHaveBeenCalledOnce()
    expect(props.onFullscreen).toHaveBeenCalledOnce()
    expect(screen.getByRole('button', { name: 'Grid' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('shows cancel controls while tools are active', () => {
    const props = defaultProps()
    const { rerender } = render(
      <ViewerToolbar {...props} viewerMode="place-issue" />,
    )

    expect(screen.getByRole('button', { name: 'Cancel add issue' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    rerender(<ViewerToolbar {...props} viewerMode="measure" />)
    expect(screen.getByRole('button', { name: 'Cancel measure' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('shows clear measurement and exit isolation when needed', () => {
    const props = defaultProps()
    render(<ViewerToolbar {...props} hasMeasurement isolated />)

    fireEvent.click(screen.getByRole('button', { name: 'Clear measurement' }))
    fireEvent.click(screen.getByRole('button', { name: 'Exit isolation' }))

    expect(props.onClearMeasurement).toHaveBeenCalledOnce()
    expect(props.onExitIsolation).toHaveBeenCalledOnce()
  })


  it('removes issue creation controls in read-only mode', () => {
    render(<ViewerToolbar {...defaultProps()} readOnly />)

    expect(screen.queryByRole('button', { name: 'Add issue' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Measure distance' })).toBeInTheDocument()
  })
})
