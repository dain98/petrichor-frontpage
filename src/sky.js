import * as T from 'three'
import { batch, randomSequence } from './geometry.js'
import noise from './noise.glsl?raw'

// A whole ring of cumulus so the wind never has to turn around or reset.
function clouds(scene, time) {
  const random = randomSequence(8742)
  const bank = new T.Group()
  const puff = new T.SphereGeometry(1, 14, 9)
  const mist = new T.ShaderMaterial({
    uniforms: { time },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float time;
      varying vec3 n;
      varying vec3 ray;
      varying float altitude;
      varying vec2 cloudUV;
      void main() {
        vec3 p = (instanceMatrix * vec4(position, 1.)).xyz;
        vec3 wind = sin(p.yzx * .26 + time*.13) + .5 * sin(p.zxy * .54 - time*.18);
        p += normal * dot(wind,vec3(1.05));
        vec4 world = modelMatrix * vec4(p,1.);
        n = mat3(modelMatrix)*normal;
        ray = world.xyz - cameraPosition;
        altitude = p.y;
        cloudUV = p.xy;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      varying vec3 n;
      varying vec3 ray;
      varying float altitude;
      varying vec2 cloudUV;
      ${noise}
      void main() {
        vec3 N = normalize(n);
        vec3 V = normalize(ray);
        float edge = abs(dot(N,V));
        float fluff = noise2(cloudUV*.23)*.63 + noise2(cloudUV*.72)*.37;
        float top = smoothstep(4.,96.,altitude);
        float light = dot(N,normalize(vec3(-.86,1.,.23))) + .33*(fluff-.5);
        vec3 shadow = mix(vec3(.655,.76,.93), vec3(.83,.87,.99),top);
        vec3 white = mix(vec3(.98,.985,1.), vec3(1.,.97,.87),top);
        vec3 color = mix(shadow,white,smoothstep(-.58,.68,light+.3*top));
        float glow = smoothstep(.87,1.,dot(V,normalize(vec3(-.51,.21,-1.))));
        color += vec3(.14,.095,.039) * glow * (1.45-edge);
        float soft = smoothstep(.03,.53,edge+.32*(fluff-.54));
        gl_FragColor = vec4(color,soft * smoothstep(0.,25.,altitude)*.94);
      }`,
  })
  const heights = [55, 80, 44, 123, 65, 102, 45, 76, 122, 50, 95, 52, 109]
  heights.forEach((height, i) => {
    // Separate clusters let the renderer cull clouds behind the camera.
    const cluster = new T.Group()
    cluster.rotation.y = (-2 * Math.PI * i) / heights.length
    bank.add(cluster)
    const { part, finish } = batch(cluster)
    // Broad bases recede behind tighter towers. Draw from far to near.
    for (let j = 0; j < 56; j++) {
      const f = random() ** 2
      const a = (random() - 0.5) * (0.61 - 0.52 * f) + 0.045 * Math.sin(f * 4 + i)
      const distance = 610 - j * 1.6
      const r = 8 + random() * 25
      part(
        cluster,
        puff,
        0xffffff,
        Math.sin(a) * distance,
        13 + height * f,
        -Math.cos(a) * distance,
        r * (1.76 - 0.95 * f),
        r * (0.45 + f * 0.61),
        r,
        mist,
      )
    }
    finish()
  })
  scene.add(bank)
  return bank
}

export function sky(scene) {
  const time = { value: 0 }
  const bank = clouds(scene, time)
  const dome = new T.Mesh(
    new T.SphereGeometry(950, 32, 16),
    new T.ShaderMaterial({
      uniforms: { time },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
      varying vec3 direction;
      void main() {
        direction = position;
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
      }`,
      fragmentShader: `
      uniform float time;
      varying vec3 direction;
      ${noise}
      void main() {
        vec3 ray = normalize(direction);
        float h = max(0.,ray.y);
        float sun = max(0., dot(ray, normalize(vec3(-.51,.21,-1.))));
        vec3 color = mix(vec3(.92,.984,1.),vec3(.19,.64,.94),1.-exp(-8.*h));
        color = mix(color,vec3(.035,.30,.72),smoothstep(.06,.57,h));
        vec2 p = ray.xz / (.07+h) * vec2(2.,8.);
        p.x -= time*.025;
        float curl = noise2(p*.38);
        p.y += 2.5*curl;
        float streak = noise2(p)*.61 + noise2(p*2.6)*.27 + noise2(p*6.)*.12;
        color += .19 * smoothstep(.58,.9,streak);
        color += vec3(1.,.81,.47) * (.18*pow(sun,15.) + .49*pow(sun,145.) + .88*pow(sun,2200.));
        gl_FragColor = vec4(color,1.);
      }`,
    }),
  )
  dome.frustumCulled = false
  dome.renderOrder = -10
  scene.add(dome)
  return (t) => {
    time.value = t
    bank.rotation.y = -t * 0.0068
  }
}
