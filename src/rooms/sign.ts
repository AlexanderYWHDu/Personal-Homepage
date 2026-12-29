import * as THREE from 'three';

/** A crotchet rest, 1.2 tall, its middle at the origin. */
export function restSign(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(-0.17, 0.6); s.lineTo(0.2, 0.17); s.bezierCurveTo(0.05, 0.03, 0.06, -0.08, 0.26, -0.3);
  s.bezierCurveTo(0.03, -0.2, -0.13, -0.32, 0.07, -0.6); s.bezierCurveTo(-0.27, -0.42, -0.34, -0.1, 0.02, -0.17);
  s.lineTo(-0.21, 0.11); s.bezierCurveTo(-0.05, 0.27, -0.03, 0.42, -0.17, 0.6);
  return s;
}
