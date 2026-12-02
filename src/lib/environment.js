// Procedural lighting environments. Each is a small scene of emissive
// "softboxes" inside a dim room, baked once with PMREMGenerator.fromScene.
// No HDRI download: the light rig is part of the art direction.

import * as THREE from 'three';

function panel(w, h, color, intensity) {
  const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false });
  m.color.copy(color).multiplyScalar(intensity);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
}

// Soft-edged round light (a disc with a radial falloff drawn in the shader).
function softDisc(radius, color, intensity) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uColor: { value: color.clone().multiplyScalar(intensity) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 uColor; varying vec2 vUv; void main(){ float d = length(vUv-0.5)*2.0; float f = smoothstep(1.0, 0.35, d); gl_FragColor = vec4(uColor*f, 1.0); }',
    side: THREE.DoubleSide,
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), m);
}

// Place a light card at `pos`, facing the origin.
function aim(mesh, x, y, z) {
  mesh.position.set(x, y, z);
  mesh.lookAt(0, 0, 0);
  return mesh;
}

// The camera looks down -Z at the surface, so a coin lying flat reflects
// whatever is at +Z (behind the camera). Lights live in that hemisphere.
const RIGS = {
  // A: bright airy studio. Large overhead softbox plus a big side key, with
  // dark flags between them: metal needs darks next to brights to read as metal.
  paper(scene) {
    scene.background = new THREE.Color().setRGB(0.09, 0.085, 0.08);
    const W = new THREE.Color(1, 0.98, 0.95);
    scene.add(aim(panel(9, 4, W, 3.0), 0, 4.5, 5.5));          // overhead
    scene.add(aim(panel(4.5, 7, W, 4.2), 7, 3.5, 1.0));        // side key, upper right horizon
    scene.add(aim(panel(1.0, 7, W, 6.0), -6.5, 0, 3.5));       // left strip
    scene.add(aim(panel(10, 3, new THREE.Color(0.95, 0.9, 0.82), 0.9), 0, -6, 2)); // paper bounce
    scene.add(aim(panel(6, 6, W, 0.5), 3, 3, -6));
  },
  // B: night vault. Near-black room, one key, thin rim strips.
  vault(scene) {
    scene.background = new THREE.Color().setRGB(0.006, 0.006, 0.007);
    const W = new THREE.Color(1, 0.97, 0.93);
    scene.add(aim(panel(5, 3.2, W, 9), 3, 4, 5));              // key, above right
    scene.add(aim(panel(0.8, 6, W, 12), 7, 3.5, 0.6));         // strip on the upper right horizon
    scene.add(aim(panel(0.35, 8, W, 16), -6.5, 0, 3));         // rim left
    scene.add(aim(panel(8, 0.3, new THREE.Color(0.9, 0.93, 1), 9), 0, -5.5, 3.5)); // cool kicker below
  },
  // C: teller's counter. Warm lamp above, cream bounce card, green felt bounce.
  counter(scene) {
    scene.background = new THREE.Color().setRGB(0.05, 0.035, 0.025);
    const lamp = new THREE.Color(1.0, 0.76, 0.48);
    scene.add(aim(softDisc(2.6, lamp, 10), 0.8, 4.6, 5));     // lamp above
    scene.add(aim(softDisc(2.6, lamp, 8), 6.5, 3.8, 0.8));     // lamp seen low, upper right
    scene.add(aim(panel(3.5, 6, new THREE.Color(1, 0.9, 0.74), 1.6), -6, -0.5, 4));
    scene.add(aim(panel(14, 6, new THREE.Color(0.08, 0.2, 0.13), 0.22), 0, -6, 1));
    scene.add(aim(panel(14, 14, new THREE.Color(0.06, 0.16, 0.1), 0.15), 0, 0, -6));
  },
};

export function buildEnvironment(renderer, rig) {
  const scene = new THREE.Scene();
  RIGS[rig](scene);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const rt = pmrem.fromScene(scene, 0.035);
  pmrem.dispose();
  scene.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) o.material.dispose();
  });
  return rt.texture;
}
