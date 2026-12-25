// Y up, +Z toward the viewer. One GPU buffer per reusable model.
export const TAU = Math.PI * 2;
const { sin, cos } = Math;
export function mesh() {
  const vertices: number[] = [],
    indices: number[] = [];
  // Sample a parametric surface. The fourth component, if given, is local occlusion.
  function surface(
    col: number,
    nu: number,
    nv: number,
    point: (u: number, v: number) => [number, number, number, number?],
    shine = 0,
    wrap = true,
    skipCell?: (i: number, j: number) => boolean,
  ) {
    const base = vertices.length / 10;
    const step = 1 / nu;
    for (let j = 0; j <= nv; j++) {
      const v = j / nv;
      for (let i = 0; i <= nu; i++) {
        const u = i / nu;
        const [x, y, z, ao = 1] = point(u, v);
        const left = wrap ? u - step : Math.max(0, u - step);
        const right = wrap ? u + step : Math.min(1, u + step);
        let a = point(left, v),
          b = point(right, v);
        // The ends of a cap collapse to one point. Sample the tangent one row in.
        if (a[0] === b[0] && a[1] === b[1] && a[2] === b[2]) {
          const near = v === 0 ? 1 / nv : v - 1 / nv;
          a = point(left, near);
          b = point(right, near);
        }
        const c = point(u, Math.max(0, v - 1 / nv)),
          d = point(u, Math.min(1, v + 1 / nv));
        const ux = b[0] - a[0],
          uy = b[1] - a[1],
          uz = b[2] - a[2];
        const vx = d[0] - c[0],
          vy = d[1] - c[1],
          vz = d[2] - c[2];
        const nx = uy * vz - uz * vy,
          ny = uz * vx - ux * vz,
          nz = ux * vy - uy * vx;
        const len = Math.hypot(nx, ny, nz) || 1;
        vertices.push(
          x,
          y,
          z,
          nx / len,
          ny / len,
          nz / len,
          ((col >> 16) * ao) / 255,
          (((col >> 8) & 255) * ao) / 255,
          ((col & 255) * ao) / 255,
          shine,
        );
        if (i && j && !skipCell?.(i - 1, j - 1)) {
          const k = base + j * (nu + 1) + i;
          indices.push(k - nu - 2, k - nu - 1, k, k - nu - 2, k, k - 1);
        }
      }
    }
  }
  function ball(
    col: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    l = w,
    shine = 0,
    n = 16,
  ) {
    surface(
      col,
      n,
      n / 2,
      (u, v) => {
        const t = u * TAU,
          a = (v - 0.5) * (Math.PI - 0.0001);
        return [x + w * sin(t) * cos(a), y + h * sin(a), z + l * cos(t) * cos(a)];
      },
      shine,
    );
  }
  function lathe(
    col: number,
    profile: [number, number, number?][],
    x = 0,
    z = 0,
    n = 24,
    shine = 0,
  ) {
    surface(
      col,
      n,
      profile.length - 1,
      (u, v) => {
        const [r, h, ao] = profile[Math.round(v * (profile.length - 1))];
        return [x + r * sin(u * TAU), h, z + r * cos(u * TAU), ao];
      },
      shine,
    );
  }
  function drum(col: number, y: number, r: number, h: number, x = 0, z = 0, n = 24) {
    const b = Math.min(h * 0.2, r * 0.12);
    lathe(
      col,
      [
        [0.001, y],
        [r - b, y],
        [r, y + b],
        [r, y + h - b],
        [r - b, y + h],
        [0.001, y + h],
      ],
      x,
      z,
      n,
    );
  }
  return { surface, ball, lathe, drum, vertices, indices };
}

const vertex = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec4 color;
uniform mat3 rotation;
uniform vec4 placement;
uniform vec3 view;
out vec3 rgb;
out vec3 n;
out float shine;
out float depth;
void main(){
  vec3 p = rotation * position * placement.w + placement.xyz;
  depth = -p.z;
  gl_Position = vec4(p.xy * view.xy + vec2(0.,view.z * depth), depth*1.001-.2, depth);
  n = rotation * normal;
  rgb=color.rgb;
  shine=color.a;
}`;

const fragment = `#version 300 es
precision highp float;
in vec3 rgb;
in vec3 n;
in float depth;
in float shine;
uniform float opacity;
out vec4 frag;
void main(){
  vec3 normal=normalize(n);
  vec3 sun=normalize(vec3(-.52,.8,.48));
  float light=dot(normal,sun);
  float diffuse=smoothstep(-.72,.87,light);
  vec3 fill=mix(vec3(.63,.69,.85),vec3(1.065,1.035,1.),diffuse);
  vec3 c=rgb*fill;
  float rim=pow(max(0.,1.-abs(normal.z)),3.);
  c+=rim*vec3(.155,.19,.23)*(.6+.45*normal.y);
  c+=shine*pow(max(0.,dot(normal,normalize(vec3(-.43,.62,.7)))),32.);
  c+=shine*.15*pow(max(0.,light),8.);
  float fog=smoothstep(10.,58.,depth);
  c=mix(c,vec3(.72,.92,1.),fog*.95);
  frag=vec4(c*opacity,opacity);
}`;

export function renderer(canvas: HTMLCanvasElement) {
  const context = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!context) return null;
  const gl = context;
  const program = gl.createProgram();
  function shader(type: number, source: string) {
    const s = gl.createShader(type);
    if (!s) throw Error("Failed to create shader");
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      throw Error(gl.getShaderInfoLog(s) ?? "Shader compilation failed");
    gl.attachShader(program, s);
  }
  shader(gl.VERTEX_SHADER, vertex);
  shader(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw Error(gl.getProgramInfoLog(program) ?? "Program link failed");
  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const opacity = gl.getUniformLocation(program, "opacity");
  gl.uniform1f(opacity, 1);
  const view = gl.getUniformLocation(program, "view");
  const placement = gl.getUniformLocation(program, "placement");
  const rotation = gl.getUniformLocation(program, "rotation");
  function begin(aspect: number, focal: number, offset: number) {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform3f(view, (2 * focal) / aspect, 2 * focal, offset);
  }
  function model({ vertices, indices }: ReturnType<typeof mesh>) {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(indices), gl.STATIC_DRAW);
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, i === 2 ? 4 : 3, gl.FLOAT, false, 40, i * 12);
    }
    const count = indices.length;
    return (
      x: number,
      y: number,
      depth: number,
      size = 1,
      yaw = 0,
      pitch = 0,
      roll = 0,
      alpha = 1,
    ) => {
      const a = cos(yaw),
        b = sin(yaw),
        c = cos(pitch),
        d = sin(pitch),
        e = cos(roll),
        f = sin(roll);
      gl.uniformMatrix3fv(rotation, false, [
        a * e - b * d * f,
        a * f + b * d * e,
        -b * c,
        -f * c,
        e * c,
        d,
        b * e + a * d * f,
        b * f - a * d * e,
        a * c,
      ]);
      gl.uniform4f(placement, x, y, -depth, size);
      gl.bindVertexArray(vao);
      if (alpha < 1) {
        gl.enable(gl.BLEND);
        gl.uniform1f(opacity, alpha);
      }
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, 0);
      if (alpha < 1) {
        gl.disable(gl.BLEND);
        gl.uniform1f(opacity, 1);
      }
    };
  }
  function beginForeground() {
    gl.clear(gl.DEPTH_BUFFER_BIT);
  }
  return { begin, beginForeground, model };
}
