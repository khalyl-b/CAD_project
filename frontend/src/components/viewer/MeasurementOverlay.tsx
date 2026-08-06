import { Html, Line } from '@react-three/drei'
import * as THREE from 'three'

import type { ModelUnit } from '../../types/project'
import type { MeasurementPoint } from '../../types/viewer'
import { distanceBetweenPoints, formatMeasurementDistance } from '../../utils/modelScene'

interface MeasurementOverlayProps {
  points: MeasurementPoint[]
  unit: ModelUnit
  markerRadius: number
}

export function MeasurementOverlay({ points, unit, markerRadius }: MeasurementOverlayProps) {
  if (!points.length) return null

  const vectors = points.map(
    (point) => new THREE.Vector3(point.position.x, point.position.y, point.position.z),
  )

  const distance = points.length === 2
    ? distanceBetweenPoints(points[0].position, points[1].position)
    : null
  const midpoint = points.length === 2
    ? vectors[0].clone().add(vectors[1]).multiplyScalar(0.5)
    : null

  return (
    <group>
      {vectors.map((vector, index) => (
        <group key={points[index].id} position={vector}>
          <mesh renderOrder={10}>
            <sphereGeometry args={[markerRadius, 18, 18]} />
            <meshStandardMaterial color={index === 0 ? '#1d4ed8' : '#ef6c00'} depthTest={false} />
          </mesh>
          <Html center distanceFactor={8} zIndexRange={[90, 0]}>
            <span className="measurement-point-label">{index + 1}</span>
          </Html>
        </group>
      ))}

      {vectors.length === 2 ? (
        <>
          <Line
            points={vectors}
            color="#173f8a"
            lineWidth={2.5}
          />
          {midpoint && distance !== null ? (
            <Html position={midpoint} center distanceFactor={7} zIndexRange={[100, 0]}>
              <span className="measurement-distance-label">
                {formatMeasurementDistance(distance, unit)}
              </span>
            </Html>
          ) : null}
        </>
      ) : null}
    </group>
  )
}
