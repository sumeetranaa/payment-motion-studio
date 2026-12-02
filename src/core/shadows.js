// Soft shadows onto the stage surface (the plane z = 0, which is where the DOM
// phone lies). Two layers:
//   contact — straight down, tight blur, dark: grounds objects that touch.
//   cast    — projected along the key light, wide blur, light: gives direction.
// Each layer renders the objects once into a small target with a shader that
// writes "darkness = closeness to the surface", then blurs it.

import * as THREE from 'three';

const occluderVS = /* glsl */ `
  uniform vec2 uShear;      // light direction x/z, y/z: projects along the light
  uniform float uMaxHeight; // height at which the shadow has faded out
  varying float vHeight;
  #include <common>
  #include <morphtarget_pars_vertex>
  void main() {
    #include <begin_vertex>
    vec4 world = modelMatrix * vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      world = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
    #endif
    vHeight = max(world.z, 0.0);
    world.xy -= uShear * world.z;
    world.z = 0.0;
    gl_Position = projectionMatrix * viewMatrix * world;
  }`;

const occluderFS = /* glsl */ `
  uniform float uMaxHeight;
  uniform float uFalloff;
  varying float vHeight;
  void main() {
    float k = 1.0 - clamp(vHeight / uMaxHeight, 0.0, 1.0);
    gl_FragColor = vec4(0.0, 0.0, 0.0, pow(k, uFalloff));
  }`;

const blurVS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const blurFS = /* glsl */ `
  uniform sampler2D tMap; uniform vec2 uDir; varying vec2 vUv;
  void main() {
    float w[5]; w[0]=0.2270270270; w[1]=0.1945945946; w[2]=0.1216216216; w[3]=0.0540540541; w[4]=0.0162162162;
    float a = texture2D(tMap, vUv).a * w[0];
    for (int i = 1; i < 5; i++) {
      a += texture2D(tMap, vUv + uDir * float(i)).a * w[i];
      a += texture2D(tMap, vUv - uDir * float(i)).a * w[i];
    }
    gl_FragColor = vec4(0.0, 0.0, 0.0, a);
  }`;

class ShadowLayer {
  constructor(size, opts) {
    const rtOpts = { type: THREE.HalfFloatType, depthBuffer: true };
    this.rtA = new THREE.WebGLRenderTarget(size.x, size.y, rtOpts);
    this.rtB = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, depthBuffer: false });
    this.opts = opts;
    this.occluder = new THREE.ShaderMaterial({
      vertexShader: occluderVS,
      fragmentShader: occluderFS,
      uniforms: {
        uShear: { value: new THREE.Vector2(...opts.shear) },
        uMaxHeight: { value: opts.maxHeight },
        uFalloff: { value: opts.falloff },
      },
      transparent: false,
      depthWrite: false,
      depthTest: false,
      blending: THREE.CustomBlending,
      // keep the darkest value where shapes overlap
      blendEquation: THREE.MaxEquation,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      side: THREE.DoubleSide,
    });
    this.blur = new THREE.ShaderMaterial({
      vertexShader: blurVS,
      fragmentShader: blurFS,
      uniforms: { tMap: { value: null }, uDir: { value: new THREE.Vector2() } },
      depthTest: false,
      depthWrite: false,
    });
  }
}

export class SurfaceShadows {
  // bounds: {width, height} of the surface in world units, centred on origin.
  constructor(renderer, bounds, { color, contact, cast }) {
    this.renderer = renderer;
    this.bounds = bounds;
    const aspect = bounds.width / bounds.height;
    const size = new THREE.Vector2(Math.round(512 * aspect), 512);
    this.layers = [new ShadowLayer(size, contact), new ShadowLayer(size, cast)];
    this.cam = new THREE.OrthographicCamera(-bounds.width / 2, bounds.width / 2, bounds.height / 2, -bounds.height / 2, 0.1, 100);
    this.cam.position.set(0, 0, 50);
    this.quadScene = new THREE.Scene();
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.quadScene.add(this.quad);

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        tContact: { value: this.layers[0].rtA.texture },
        tCast: { value: this.layers[1].rtA.texture },
        uColor: { value: new THREE.Color(color) },
        uContact: { value: contact.opacity },
        uCast: { value: cast.opacity },
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: /* glsl */ `
        uniform sampler2D tContact, tCast; uniform vec3 uColor; uniform float uContact, uCast; varying vec2 vUv;
        void main() {
          float a = texture2D(tContact, vUv).a * uContact;
          float b = texture2D(tCast, vUv).a * uCast;
          float s = 1.0 - (1.0 - a) * (1.0 - b);
          gl_FragColor = vec4(uColor * s, s); // premultiplied
        }`,
      transparent: true,
      depthWrite: false,
      premultipliedAlpha: true,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      toneMapped: false,
    });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(bounds.width, bounds.height), this.material);
    this.mesh.renderOrder = -1;
  }

  // Render every visible object in `scene` (except this shadow plane) into
  // the shadow targets, then blur.
  update(scene) {
    const r = this.renderer;
    const prevTarget = r.getRenderTarget();
    const prevClear = new THREE.Color();
    r.getClearColor(prevClear);
    const prevAlpha = r.getClearAlpha();
    const prevOverride = scene.overrideMaterial;
    const prevBg = scene.background;
    scene.background = null;
    this.mesh.visible = false;
    for (const layer of this.layers) {
      scene.overrideMaterial = layer.occluder;
      r.setRenderTarget(layer.rtA);
      r.setClearColor(0x000000, 0);
      r.clear();
      r.render(scene, this.cam);
      for (let i = 0; i < layer.opts.blurPasses; i++) {
        const spread = layer.opts.blur * (1 + i * 0.6);
        this.quad.material = layer.blur;
        layer.blur.uniforms.tMap.value = layer.rtA.texture;
        layer.blur.uniforms.uDir.value.set(spread / layer.rtA.width, 0);
        r.setRenderTarget(layer.rtB);
        r.render(this.quadScene, this.cam);
        layer.blur.uniforms.tMap.value = layer.rtB.texture;
        layer.blur.uniforms.uDir.value.set(0, spread / layer.rtA.height);
        r.setRenderTarget(layer.rtA);
        r.render(this.quadScene, this.cam);
      }
    }
    scene.overrideMaterial = prevOverride;
    scene.background = prevBg;
    this.mesh.visible = true;
    r.setRenderTarget(prevTarget);
    r.setClearColor(prevClear, prevAlpha);
  }
}
