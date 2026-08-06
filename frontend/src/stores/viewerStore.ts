import { create } from 'zustand'

import type { MeasurementPoint, ModelPointHit, ViewerMode } from '../types/viewer'

interface ViewerState {
  selectedComponentPath: string | null
  hiddenComponentPaths: Set<string>
  isolatedComponentPath: string | null
  viewerMode: ViewerMode
  measurementPoints: MeasurementPoint[]
  setSelectedComponentPath: (path: string | null) => void
  setViewerMode: (mode: ViewerMode) => void
  hideComponent: (path: string) => void
  showComponent: (path: string) => void
  isolateComponent: (path: string) => void
  exitIsolation: () => void
  showAllComponents: () => void
  addMeasurementPoint: (point: ModelPointHit) => void
  clearMeasurement: () => void
  cancelActiveTool: () => void
  resetViewer: () => void
}

let measurementSequence = 0

export const useViewerStore = create<ViewerState>((set) => ({
  selectedComponentPath: null,
  hiddenComponentPaths: new Set<string>(),
  isolatedComponentPath: null,
  viewerMode: 'navigate',
  measurementPoints: [],

  setSelectedComponentPath: (path) => set({ selectedComponentPath: path }),
  setViewerMode: (mode) => set({ viewerMode: mode }),

  hideComponent: (path) =>
    set((state) => {
      const hidden = new Set(state.hiddenComponentPaths)
      hidden.add(path)
      return { hiddenComponentPaths: hidden }
    }),

  showComponent: (path) =>
    set((state) => {
      const hidden = new Set(state.hiddenComponentPaths)
      for (const hiddenPath of hidden) {
        if (path === hiddenPath || path.startsWith(`${hiddenPath}/`)) {
          hidden.delete(hiddenPath)
        }
      }
      return { hiddenComponentPaths: hidden }
    }),

  isolateComponent: (path) => set({ isolatedComponentPath: path }),
  exitIsolation: () => set({ isolatedComponentPath: null }),

  showAllComponents: () =>
    set({ hiddenComponentPaths: new Set<string>(), isolatedComponentPath: null }),

  addMeasurementPoint: (point) =>
    set((state) => {
      const nextPoint: MeasurementPoint = {
        ...point,
        id: `measurement-${++measurementSequence}`,
      }
      const measurementPoints =
        state.measurementPoints.length >= 2
          ? [nextPoint]
          : [...state.measurementPoints, nextPoint]

      return {
        measurementPoints,
        viewerMode: measurementPoints.length === 2 ? 'navigate' : state.viewerMode,
      }
    }),

  clearMeasurement: () => set({ measurementPoints: [] }),

  cancelActiveTool: () =>
    set((state) => ({
      viewerMode: 'navigate',
      measurementPoints: state.viewerMode === 'measure' ? [] : state.measurementPoints,
    })),

  resetViewer: () =>
    set({
      selectedComponentPath: null,
      hiddenComponentPaths: new Set<string>(),
      isolatedComponentPath: null,
      viewerMode: 'navigate',
      measurementPoints: [],
    }),
}))
