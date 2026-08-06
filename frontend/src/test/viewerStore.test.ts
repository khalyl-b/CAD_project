import { useViewerStore } from '../stores/viewerStore'

const firstPoint = {
  componentPath: '/Assembly/Panel',
  componentName: 'Panel',
  position: { x: 0, y: 0, z: 0 },
  normal: { x: 0, y: 1, z: 0 },
}

const secondPoint = {
  ...firstPoint,
  position: { x: 3, y: 4, z: 0 },
}

describe('viewerStore', () => {
  beforeEach(() => useViewerStore.getState().resetViewer())

  it('tracks hidden and isolated components and restores show all', () => {
    const store = useViewerStore.getState()
    store.hideComponent('/Assembly/Panel')
    store.isolateComponent('/Assembly/Board')

    expect(useViewerStore.getState().hiddenComponentPaths.has('/Assembly/Panel')).toBe(true)
    expect(useViewerStore.getState().isolatedComponentPath).toBe('/Assembly/Board')

    useViewerStore.getState().showAllComponents()
    expect(useViewerStore.getState().hiddenComponentPaths.size).toBe(0)
    expect(useViewerStore.getState().isolatedComponentPath).toBeNull()
  })

  it('keeps measurement and issue modes mutually exclusive', () => {
    useViewerStore.getState().setViewerMode('place-issue')
    expect(useViewerStore.getState().viewerMode).toBe('place-issue')

    useViewerStore.getState().setViewerMode('measure')
    expect(useViewerStore.getState().viewerMode).toBe('measure')
  })


  it('cancels an active measurement and clears its first point', () => {
    useViewerStore.getState().setViewerMode('measure')
    useViewerStore.getState().addMeasurementPoint(firstPoint)

    useViewerStore.getState().cancelActiveTool()

    expect(useViewerStore.getState().viewerMode).toBe('navigate')
    expect(useViewerStore.getState().measurementPoints).toHaveLength(0)
  })

  it('returns to navigation after the second measurement point', () => {
    useViewerStore.getState().setViewerMode('measure')
    useViewerStore.getState().addMeasurementPoint(firstPoint)
    expect(useViewerStore.getState().measurementPoints).toHaveLength(1)
    expect(useViewerStore.getState().viewerMode).toBe('measure')

    useViewerStore.getState().addMeasurementPoint(secondPoint)
    expect(useViewerStore.getState().measurementPoints).toHaveLength(2)
    expect(useViewerStore.getState().viewerMode).toBe('navigate')
  })
})
