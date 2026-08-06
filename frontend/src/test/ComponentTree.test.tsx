import { fireEvent, render, screen } from '@testing-library/react'
import { vi } from 'vitest'

import { ComponentTree } from '../components/viewer/ComponentTree'
import type { ComponentTreeNode } from '../types/viewer'

const nodes: ComponentTreeNode[] = [
  {
    id: '/Assembly',
    name: 'Assembly',
    path: '/Assembly',
    type: 'Group',
    children: [
      {
        id: '/Assembly/Front Panel[0]',
        name: 'Front Panel',
        path: '/Assembly/Front Panel[0]',
        type: 'Mesh',
        children: [],
      },
    ],
  },
]

describe('ComponentTree', () => {
  it('renders model parts and selects a tree node', () => {
    const onSelect = vi.fn()
    render(
      <ComponentTree
        nodes={nodes}
        selectedPath={null}
        hiddenPaths={new Set()}
        isolatedPath={null}
        onSelect={onSelect}
        onHide={vi.fn()}
        onShow={vi.fn()}
        onIsolate={vi.fn()}
        onFit={vi.fn()}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Front Panel' }))
    expect(onSelect).toHaveBeenCalledWith('/Assembly/Front Panel[0]')
  })

  it('offers hide, show, isolate and fit actions', () => {
    const onHide = vi.fn()
    const onShow = vi.fn()
    const onIsolate = vi.fn()
    const onFit = vi.fn()
    const { rerender } = render(
      <ComponentTree
        nodes={nodes}
        selectedPath="/Assembly/Front Panel[0]"
        hiddenPaths={new Set()}
        isolatedPath={null}
        onSelect={vi.fn()}
        onHide={onHide}
        onShow={onShow}
        onIsolate={onIsolate}
        onFit={onFit}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Hide Front Panel' }))
    fireEvent.click(screen.getByRole('button', { name: 'Isolate Front Panel' }))
    fireEvent.doubleClick(screen.getByRole('button', { name: 'Front Panel' }))

    expect(onHide).toHaveBeenCalledWith('/Assembly/Front Panel[0]')
    expect(onIsolate).toHaveBeenCalledWith('/Assembly/Front Panel[0]')
    expect(onFit).toHaveBeenCalledWith('/Assembly/Front Panel[0]')

    rerender(
      <ComponentTree
        nodes={nodes}
        selectedPath={null}
        hiddenPaths={new Set(['/Assembly/Front Panel[0]'])}
        isolatedPath={null}
        onSelect={vi.fn()}
        onHide={onHide}
        onShow={onShow}
        onIsolate={onIsolate}
        onFit={onFit}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Show Front Panel' }))
    expect(onShow).toHaveBeenCalledWith('/Assembly/Front Panel[0]')
  })
})
