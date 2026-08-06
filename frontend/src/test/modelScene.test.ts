import * as THREE from 'three'

import {
  buildComponentTree,
  calculateFitDistance,
  distanceBetweenPoints,
  formatMeasurementDistance,
  createModelSelection,
  formatVector,
  getDeterministicObjectPath,
} from '../utils/modelScene'

describe('model scene utilities', () => {
  it('creates a stable hierarchy path from names and child positions', () => {
    const root = new THREE.Group()
    root.name = 'Assembly'
    const enclosure = new THREE.Group()
    enclosure.name = 'Enclosure'
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1))
    mesh.name = 'Front Panel'

    root.add(enclosure)
    enclosure.add(mesh)

    expect(getDeterministicObjectPath(mesh, root)).toBe(
      '/Assembly/Enclosure[0]/Front Panel[0]',
    )

    mesh.geometry.dispose()
  })

  it('extracts useful information from a selected mesh', () => {
    const root = new THREE.Group()
    root.name = 'Assembly'
    const material = new THREE.MeshStandardMaterial()
    material.name = 'Powder coat'
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 4, 6), material)
    mesh.name = 'Lid'
    mesh.position.set(1, 2, 3)
    root.add(mesh)
    root.updateMatrixWorld(true)

    const selection = createModelSelection(mesh, root)

    expect(selection.name).toBe('Lid')
    expect(selection.materialName).toBe('Powder coat')
    expect(selection.position).toEqual({ x: 1, y: 2, z: 3 })
    expect(selection.vertexCount).toBeGreaterThan(0)
    expect(selection.triangleCount).toBeGreaterThan(0)

    mesh.geometry.dispose()
    material.dispose()
  })

  it('scales the camera distance for very small and very large models', () => {
    const small = calculateFitDistance(0.1, 45, 16 / 9)
    const medium = calculateFitDistance(10, 45, 16 / 9)
    const large = calculateFitDistance(500, 45, 16 / 9)

    expect(small).toBeGreaterThan(0.1)
    expect(medium / small).toBeCloseTo(100, 5)
    expect(large / medium).toBeCloseTo(50, 5)
  })


  it('builds a serialisable component hierarchy', () => {
    const root = new THREE.Group()
    root.name = 'Assembly'
    const group = new THREE.Group()
    group.name = 'Enclosure'
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1))
    mesh.name = 'Front Panel'
    root.add(group)
    group.add(mesh)

    const tree = buildComponentTree(root)
    expect(tree[0].name).toBe('Assembly')
    expect(tree[0].children[0].name).toBe('Enclosure')
    expect(tree[0].children[0].children[0].name).toBe('Front Panel')

    mesh.geometry.dispose()
  })

  it('calculates and formats a two-point distance', () => {
    const distance = distanceBetweenPoints(
      { x: 0, y: 0, z: 0 },
      { x: 3, y: 4, z: 12 },
    )

    expect(distance).toBe(13)
    expect(formatMeasurementDistance(distance, 'millimetres')).toBe('13.00 mm')
  })

  it('formats viewer vectors to two decimal places', () => {
    expect(formatVector({ x: 1, y: -0.00001, z: 2.345 })).toBe('[1.00, 0.00, 2.35]')
  })
})
