import * as T from 'three'
import noise from './noise.glsl?raw'

export const seaLevel = -6

// Reflect just the bay, not the high terrace behind the viewer.
export function sea(scene, coast) {
  const reflection = new T.WebGLRenderTarget(640, 360)
  const mirror = new T.PerspectiveCamera()
  const uniforms = {
    time: { value: 0 },
    reflected: { value: reflection.texture },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      uniform float time;
      varying vec3 world;
      varying vec4 clip;
      void main() {
        world = (modelMatrix * vec4(position,1.)).xyz;
        world.y += .065*sin(world.z*1.8 + .3*world.x + time*1.3)
                 + .035*sin(world.x*1.1 + world.z - time);
        clip = projectionMatrix * viewMatrix * vec4(world,1.);
        gl_Position = clip;
      }`,
    fragmentShader: `
      varying vec3 world;
      varying vec4 clip;
      uniform sampler2D reflected;
      uniform float time;
      ${noise}
      void main() {
        vec3 ray = normalize(world-cameraPosition);
        float dist = distance(cameraPosition,world);
        vec2 p = world.xz;
        vec2 q = p * vec2(.56,2.4);
        float swell = noise2(q*.39 + vec2(.19,.31)*time);
        float chop = noise2(q + vec2(.2,-.73)*time + swell);
        float ripple = noise2(q*2.8 + vec2(-.38,.87)*time);
        // Fade detail smaller than a screen pixel before it can shimmer.
        float footprint = length(fwidth(q));
        float fine = mix(noise2(q*7.2 - time*.72), .5, smoothstep(.09,.6,footprint));
        ripple = mix(ripple,.5,smoothstep(.25,1.4,footprint));
        float surface = .45*chop + .23*ripple + .12*fine + .2*swell;
        vec2 uv = clip.xy/clip.w * vec2(.5,-.5) + .5;
        vec2 offset = vec2(ripple-.5, surface-.5) * vec2(.021,.174);
        vec3 mirror = texture2D(reflected, clamp(uv+offset,.002,.998)).rgb;
        float reef = noise2(p*.056) * .7 + noise2(p*.135) * .3;
        float lagoon = 1.-smoothstep(5.,40.,-p.y + 17.*(reef-.5));
        vec3 deep = mix(vec3(.008,.28,.56),vec3(.04,.595,.82),reef);
        vec3 color = mix(deep,vec3(.16,.94,.84),lagoon);
        color += (surface-.5)*vec3(.10,.23,.27);
        float fresnel = pow(1.-abs(ray.y), 4.);
        color = mix(color,mirror,.11+.56*fresnel);
        float sunPath = exp(-pow(abs(ray.x+.45)*9.,2.));
        float spark = smoothstep(.765-.18*sunPath,.88-.21*sunPath,surface);
        color += vec3(1.,.91,.73)*(.29*sunPath + spark*(.73+sunPath));

        // Small, intermittent sun glints anchored on wave crests.
        vec2 cell = p*vec2(.36,.12);
        float seed = hash(floor(cell));
        vec2 d = abs(fract(cell)-.5+.46*(vec2(seed,fract(seed*53.))-.5));
        vec2 px = d / max(fwidth(cell), vec2(.001));
        float flash = smoothstep(.945,1.,sin(time*(1.6+seed)+seed*50.));
        float sparkle = exp(-.23*px.x-1.65*px.y)+exp(-1.7*px.x-.35*px.y);
        color += vec3(1.,.96,.81)*sparkle*flash*(.66+sunPath)*(1.-smoothstep(42.,84.,dist));
        float rocks = length((p-vec2(50.,-93.))*vec2(.123,.205));
        float shoal = 1.-smoothstep(.65,1.56,rocks+.13*reef);
        color = mix(color,vec3(.08,.88,.77),shoal*.64);
        color += .55 * (1.-smoothstep(.04,.24,abs(rocks+.13*swell-.98))) * smoothstep(.21,.72,fine);
        float shore = -12. - p.y - .64*sin(p.x*.41) - .21*sin(p.x*.93);
        float foam = shore + .38*sin(time*1.3-p.y) + .23*chop;
        color = mix(color,vec3(.94,1.,1.), (1.-smoothstep(.05,.88,abs(foam-.42))) * smoothstep(.21,.57,fine));
        color = mix(color,vec3(.69,.87,.97),smoothstep(85.,440.,dist));
        gl_FragColor = vec4(color,1.);
      }`,
  })
  // Spend triangles on the near waves, leaving a coarser horizon.
  const water = new T.PlaneGeometry(2, 2, 160, 160)
  const vertices = water.attributes.position
  const spread = (u) => 75 * u + 620 * u ** 5
  for (let i = 0; i < vertices.count; i++) {
    vertices.setXY(i, spread(vertices.getX(i)), spread(vertices.getY(i)) + 36)
  }
  const surface = new T.Mesh(water, material)
  surface.rotation.x = -Math.PI / 2
  surface.position.y = seaLevel
  scene.add(surface)
  let last = -1
  return (renderer, camera, t, refresh) => {
    uniforms.time.value = t
    const mirrorY = 2 * seaLevel - camera.position.y
    const shift = Math.abs(camera.position.x - mirror.position.x) + Math.abs(mirrorY - mirror.position.y)
    // Reuse the reflection between updates. Wave distortion still runs every frame.
    if (!refresh && t - last < (shift < 0.01 ? 0.17 : 0.05)) return
    last = t
    mirror.copy(camera)
    mirror.position.y = mirrorY
    mirror.rotation.x *= -1
    renderer.setRenderTarget(reflection)
    renderer.clear()
    renderer.render(coast, mirror)
    renderer.setRenderTarget(null)
  }
}
