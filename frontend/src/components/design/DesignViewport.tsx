import { useEffect, useMemo, useState } from 'react'
import { Bounds, Grid, OrbitControls, PerspectiveCamera, useBounds } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'

import type { DesignDocument, DesignNode } from '../../types/design'
import { getTopLevelNodes } from '../../utils/designGraph'
import { buildNodeGeometry } from '../../utils/designGeometry'

interface DesignObjectProps {
  document: DesignDocument
  node: DesignNode
  selected: boolean
  onSelect: (nodeId: string) => void
  onReady: () => void
  onError: (nodeId: string, message: string | null) => void
}

function DesignObject({ document, node, selected, onSelect, onReady, onError }: DesignObjectProps) {
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null)

  useEffect(() => {
    let active = true
    setGeometry((previous) => {
      previous?.dispose()
      return null
    })
    onError(node.id, null)

    buildNodeGeometry(document, node.id)
      .then((nextGeometry) => {
        if (!active) {
          nextGeometry.dispose()
          return
        }
        setGeometry(nextGeometry)
        onReady()
      })
      .catch((error: unknown) => {
        if (!active) return
        onError(node.id, error instanceof Error ? error.message : 'This solid could not be generated.')
      })

    return () => {
      active = false
    }
  }, [document, node.id, onError, onReady])

  useEffect(
    () => () => {
      geometry?.dispose()
    },
    [geometry],
  )

  if (!geometry || !node.visible) return null

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    onSelect(node.id)
  }

  return (
    <mesh geometry={geometry} onClick={handleClick} castShadow receiveShadow>
      <meshStandardMaterial
        color={node.color}
        roughness={0.58}
        metalness={0.06}
        emissive={selected ? '#173d8f' : '#000000'}
        emissiveIntensity={selected ? 0.55 : 0}
      />
    </mesh>
  )
}

function FitController({ request, geometryVersion }: { request: number; geometryVersion: number }) {
  const bounds = useBounds()
  useEffect(() => {
    const timer = window.setTimeout(() => {
      bounds.refresh().clip().fit()
    }, 30)
    return () => window.clearTimeout(timer)
  }, [bounds, geometryVersion, request])
  return null
}

interface DesignViewportProps {
  document: DesignDocument
  selectedNodeId: string | null
  fitRequest: number
  onSelect: (nodeId: string | null) => void
}

export function DesignViewport({
  document,
  selectedNodeId,
  fitRequest,
  onSelect,
}: DesignViewportProps) {
  const [geometryVersion, setGeometryVersion] = useState(0)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const topLevelNodes = useMemo(() => getTopLevelNodes(document), [document])

  const handleReady = useMemo(
    () => () => setGeometryVersion((value) => value + 1),
    [],
  )
  const handleError = useMemo(
    () => (nodeId: string, message: string | null) => {
      setErrors((current) => {
        if (!message) {
          if (!(nodeId in current)) return current
          const next = { ...current }
          delete next[nodeId]
          return next
        }
        return { ...current, [nodeId]: message }
      })
    },
    [],
  )

  return (
    <section className="design-viewport-shell">
      <div className="design-viewport" aria-label="3D design workspace">
        <Canvas
          dpr={[1, 2]}
          shadows
          onPointerMissed={() => onSelect(null)}
          gl={{ antialias: true }}
        >
          <color attach="background" args={['#f4f6fa']} />
          <PerspectiveCamera makeDefault position={[120, 90, 120]} fov={45} near={0.01} far={10_000_000} />
          <ambientLight intensity={1.15} />
          <directionalLight position={[90, 140, 80]} intensity={1.8} castShadow />
          <directionalLight position={[-80, 40, -60]} intensity={0.55} />

          <Bounds margin={1.25} observe>
            {topLevelNodes.map((node) => (
              <DesignObject
                key={node.id}
                document={document}
                node={node}
                selected={node.id === selectedNodeId}
                onSelect={(nodeId) => onSelect(nodeId)}
                onReady={handleReady}
                onError={handleError}
              />
            ))}
            <FitController request={fitRequest} geometryVersion={geometryVersion} />
          </Bounds>

          <Grid
            infiniteGrid
            fadeDistance={1000}
            fadeStrength={2}
            cellSize={10}
            sectionSize={50}
            sectionThickness={1}
          />
          <OrbitControls makeDefault enableDamping dampingFactor={0.08} />
        </Canvas>
      </div>

      {Object.keys(errors).length > 0 ? (
        <div className="design-geometry-errors" role="status">
          {Object.entries(errors).map(([nodeId, message]) => {
            const node = document.nodes.find((candidate) => candidate.id === nodeId)
            return <p key={nodeId}><strong>{node?.name ?? 'Solid'}:</strong> {message}</p>
          })}
        </div>
      ) : null}
      {document.nodes.length === 0 ? (
        <div className="design-empty-overlay">
          <strong>Start your design</strong>
          <span>Add a box, cylinder or sphere from the toolbar.</span>
        </div>
      ) : null}
    </section>
  )
}
