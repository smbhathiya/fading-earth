import { release } from "@/lib/device";
import { LAND_BITS, LAND_POINTS } from "@/lib/land";
import type { AnimalCard } from "@/lib/types";

/** Draws the Earth as points of light, with each animal's rough range in its own colour. */

const VERT = `#version 300 es
layout(location=0) in vec3 aPos;
layout(location=1) in vec4 aCol;   // colour, brightness
layout(location=2) in float aSize;
uniform mat3 uSpin; uniform vec2 uRes, uMid; uniform float uR, uDot, uTime;
out vec4 col;
void main(){
  vec3 p=uSpin*aPos;
  float per=1./(1.-p.z*.18);
  vec2 s=uMid+vec2(p.x,-p.y)*uR*per;
  gl_Position=vec4(s/uRes*2.-1.,0.,1.); gl_Position.y*=-1.;
  float front=smoothstep(-.12,.35,p.z);
  float beat=aSize>1.2?.85+.15*sin(uTime*2.+aPos.x*9.):1.;
  gl_PointSize=max(1.,uDot*aSize*per*(p.z>0.?.75+.45*p.z:.6));
  col=vec4(aCol.rgb,aCol.a*beat*mix(.13,1.,front));
}`;
const FRAG = `#version 300 es
precision mediump float; in vec4 col; out vec4 o;
void main(){ float a=col.a*smoothstep(.5,.34,length(gl_PointCoord-.5)); o=vec4(col.rgb*a,a); }`;
const BALL_VERT = `#version 300 es
uniform vec2 uRes, uMid; uniform float uR; out vec2 q;
void main(){ q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.6-1.3; vec2 s=uMid+q*uR*1.02; gl_Position=vec4(s/uRes*2.-1.,0.,1.); gl_Position.y*=-1.; }`;
const BALL_FRAG = `#version 300 es
precision highp float; in vec2 q; uniform vec3 uTint; out vec4 o;
void main(){
  float d=length(q); vec3 glow=mix(vec3(.45,.62,.85),uTint,.6);
  if(d>1.){ float g=pow(max(0.,1.-(d-1.)/.3),3.)*.3*(.45+.55*smoothstep(1.,-1.,q.x+q.y)); o=vec4(glow*g,g*.5); return; }
  float z=sqrt(1.-d*d); vec3 n=vec3(q.x,-q.y,z);
  float light=max(dot(n,normalize(vec3(-.5,.65,.6))),0.);
  float rim=pow(1.-z,3.);
  vec3 c=mix(vec3(.018,.026,.042),vec3(.06,.085,.125),light)+glow*rim*(.2+.55*light);
  c+=pow(max(dot(reflect(vec3(0.,0.,-1.),n),normalize(vec3(-.55,.7,.5))),0.),28.)*.16;
  float a=smoothstep(1.,.985,d)*.9; vec3 halo=glow*.3*(.45+.55*smoothstep(1.,-1.,q.x+q.y));
  o=vec4(c*a+halo*(1.-a/.9),max(a,.15));
}`;

const rad = Math.PI / 180;
export type V3 = [number, number, number];
export const toPoint = (lat: number, lon: number): V3 => {
  const c = Math.cos(lat * rad);
  return [c * Math.sin(lon * rad), Math.sin(lat * rad), c * Math.cos(lon * rad)];
};
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

let land: Float32Array | null = null;
/** Unpacks the land map once: one bit for each point of an even spiral over the sphere. */
function landPoints() {
  if (land) return land;
  const bits = Uint8Array.from(atob(LAND_BITS), (c) => c.charCodeAt(0));
  const out: number[] = [];
  const turn = 180 * (3 - Math.sqrt(5));
  for (let i = 0; i < LAND_POINTS; i++) {
    if (!((bits[i >> 3] >> (i & 7)) & 1)) continue;
    const lat = Math.asin(1 - (2 * (i + 0.5)) / LAND_POINTS) / rad;
    out.push(...toPoint(lat, (i * turn) % 360));
  }
  return (land = new Float32Array(out));
}

export class GlobeRenderer {
  private gl: WebGL2RenderingContext;
  private dots: WebGLProgram;
  private ball: WebGLProgram;
  private buffer: WebGLBuffer;
  private spots = new Map<WebGLProgram, Record<string, WebGLUniformLocation | null>>();
  private count = 0;
  private tint = [0.6, 0.75, 0.95];

  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) throw new Error("WebGL2 is not available");
    this.gl = gl;
    const make = (v: string, f: string) => {
      const p = gl.createProgram();
      for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
        const sh = gl.createShader(t)!;
        gl.shaderSource(sh, s);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(sh) ?? "Shader failed");
        gl.attachShader(p, sh);
      }
      gl.linkProgram(p);
      this.spots.set(p, Object.fromEntries(["uRes", "uMid", "uR", "uTint", "uSpin", "uDot", "uTime"].map((n) => [n, gl.getUniformLocation(p, n)])));
      return p;
    };
    this.dots = make(VERT, FRAG);
    this.ball = make(BALL_VERT, BALL_FRAG);
    this.buffer = gl.createBuffer();
    gl.bindVertexArray(gl.createVertexArray());
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    [[0, 3, 0], [1, 4, 12], [2, 1, 28]].forEach(([i, n, at]) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, 32, at);
    });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  /** Chooses which ranges to show, and which one stands out. */
  show(animals: AnimalCard[], selected: string | null) {
    const v: number[] = [];
    const base = landPoints();
    const dim = selected ? 0.6 : 0.62;
    for (let i = 0; i < base.length; i += 3) v.push(base[i], base[i + 1], base[i + 2], 0.62, 0.7, 0.82, dim, 1);
    this.tint = [0.6, 0.75, 0.95];
    for (const a of animals) {
      const on = a.slug === selected;
      const c = hex(a.accent);
      if (on) this.tint = c;
      for (const [lat, lon, km] of a.range) {
        const size = Math.max(km, 130) / 111;
        const n = Math.round(Math.min(Math.max(size * size * 3.2, 14), 130));
        for (let i = 0; i < n; i++) {
          const r = size * Math.sqrt((i + 0.5) / n);
          const t = i * 2.39996;
          const la = Math.min(Math.max(lat + r * Math.sin(t), -88), 88);
          v.push(...toPoint(la, lon + (r * Math.cos(t)) / Math.max(Math.cos(la * rad), 0.2)).map((x) => x * 1.006), c[0], c[1], c[2], on ? 1 : selected ? 0.16 : 0.8, on ? 1.5 : 1.1);
        }
      }
    }
    this.count = v.length / 8;
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.buffer);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, new Float32Array(v), this.gl.STATIC_DRAW);
  }

  draw(o: { width: number; height: number; dpr: number; x: number; y: number; radius: number; yaw: number; pitch: number; time: number }) {
    const gl = this.gl;
    const W = Math.round(o.width * o.dpr);
    const H = Math.round(o.height * o.dpr);
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
    }
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const set = (p: WebGLProgram) => {
      gl.useProgram(p);
      gl.uniform2f(this.spots.get(p)!.uRes, W, H);
      gl.uniform2f(this.spots.get(p)!.uMid, o.x * o.dpr, o.y * o.dpr);
      gl.uniform1f(this.spots.get(p)!.uR, o.radius * o.dpr);
    };
    set(this.ball);
    gl.uniform3f(this.spots.get(this.ball)!.uTint, this.tint[0], this.tint[1], this.tint[2]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    set(this.dots);
    gl.uniformMatrix3fv(this.spots.get(this.dots)!.uSpin, false, spin(o.yaw, o.pitch));
    gl.uniform1f(this.spots.get(this.dots)!.uDot, Math.max(o.radius * o.dpr * 0.0125, 1.6));
    gl.uniform1f(this.spots.get(this.dots)!.uTime, o.time);
    gl.drawArrays(gl.POINTS, 0, this.count);
  }

  dispose() {
    this.gl.deleteBuffer(this.buffer);
    this.gl.deleteProgram(this.dots);
    this.gl.deleteProgram(this.ball);
    release(this.gl, this.canvas);
  }
}

/** Column-major rotation: first around the poles, then tilting toward the viewer. */
export function spin(yaw: number, pitch: number) {
  const [cy, sy, cp, sp] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
  return [cy, sp * sy, -cp * sy, 0, cp, sp, sy, -sp * cy, cp * cy];
}
export const turn = (m: number[], [x, y, z]: V3): V3 => [m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z];
