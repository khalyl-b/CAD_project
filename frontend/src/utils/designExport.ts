import * as THREE from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'

import type { DesignDocument } from '../types/design'
import { getTopLevelNodes } from './designGraph'
import { buildNodeGeometry } from './designGeometry'

export async function exportDesignToGlb(document: DesignDocument): Promise<Blob> {
  const scene = new THREE.Scene()
  const disposableGeometries: THREE.BufferGeometry[] = []
  const disposableMaterials: THREE.Material[] = []

  try {
    for (const node of getTopLevelNodes(document)) {
      if (!node.visible) continue
      const geometry = await buildNodeGeometry(document, node.id)
      const material = new THREE.MeshStandardMaterial({
        color: node.color,
        metalness: 0.05,
        roughness: 0.62,
      })
      const mesh = new THREE.Mesh(geometry, material)
      mesh.name = node.name
      mesh.userData.designNodeId = node.id
      mesh.userData.designNodeType = node.node_type
      scene.add(mesh)
      disposableGeometries.push(geometry)
      disposableMaterials.push(material)
    }

    if (scene.children.length === 0) {
      throw new Error('Add at least one visible solid before exporting.')
    }

    const exporter = new GLTFExporter()
    const result = await exporter.parseAsync(scene, {
      binary: true,
      onlyVisible: true,
      trs: false,
    })
    if (!(result instanceof ArrayBuffer)) {
      throw new Error('The GLB exporter returned an unexpected result.')
    }
    return new Blob([result], { type: 'model/gltf-binary' })
  } finally {
    for (const geometry of disposableGeometries) geometry.dispose()
    for (const material of disposableMaterials) material.dispose()
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
