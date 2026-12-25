import { release } from "@/lib/device";

/**
 * Draws a cut-out photograph that can break apart into points of light and
 * form again, each point taking its colour from the photo.
 *
 * Plain WebGL2, two draw calls: the sharp photo, and the points.
 */

/** The same transparent cut-out at two sizes. */
export type Figure = { large: string; small: string };

export type Placement = {
  /** Centre of the animal, in CSS pixels from the top left of the canvas. */
  x: number;
  y: number;
  /** Width of the animal in CSS pixels. */
  width: number;
};

const PHOTO_VERT = `#version 300 es
uniform vec2 uRes, uCentre, uSize, uTilt;
out vec2 uv;
void main(){
  uv=vec2(gl_VertexID&1,gl_VertexID>>1);
  vec2 p=uCentre+(uv-.5)*uSize+uTilt;
  gl_Position=vec4(p/uRes*2.-1.,0.,1.); gl_Position.y*=-1.;
}`;

const NOISE = `
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
// 0 to 1: when each part of the animal lets go. The side facing away goes first.
float order(vec2 uv){ return (noise(uv*vec2(9.,6.))*.45+noise(uv*vec2(38.,26.))*.2+(1.-uv.x)*.35); }`;

const PHOTO_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uPhoto;
uniform float uBurst;
uniform vec3 uTint;
in vec2 uv; out vec4 o;
${NOISE}
void main(){
  vec4 p=texture(uPhoto,uv);
  if(uBurst<.001){ o=p; return; }
  float k=order(uv), e=uBurst*1.25-.12;
  float keep=smoothstep(e-.015,e+.05,k);
  float rim=keep*(1.-smoothstep(e+.03,e+.075,k))*step(.001,uBurst);
  o=vec4((p.rgb+uTint*rim*.45*p.a)*keep,p.a*keep);
}`;

/** A soft shadow on the ground, drawn here because a CSS shadow would be redone on every frame. */
const SHADE_FRAG = `#version 300 es
precision mediump float;
uniform float uBurst;
in vec2 uv; out vec4 o;
void main(){ float d=length(uv*2.-1.); float a=pow(max(0.,1.-d),1.5)*uBurst; o=vec4(vec3(.05,.1,.1)*a,a); }`;

const POINT_VERT = `#version 300 es
precision highp float;
uniform sampler2D uPhoto;
uniform vec2 uRes, uCentre, uSize, uTilt, uGrid, uPtr;
uniform float uBurst, uTime, uDot, uDrift, uStray;
out vec4 col;
${NOISE}
void main(){
  float id=float(gl_VertexID);
  vec2 cell=vec2(mod(id,uGrid.x),floor(id/uGrid.x));
  float r1=hash(cell+.17), r2=hash(cell+7.31), r3=hash(cell+19.7);
  vec2 uv=(cell+vec2(r1,r2))/uGrid;
  float m=textureLod(uPhoto,uv,1.).a;
  float k=order(uv), e=uBurst*1.25-.12;
  float gone=clamp((e-k)*2.2+.12,0.,1.)*step(.001,uBurst);

  // A few points are always leaving from the outline, even when the animal is whole.
  float outline=1.-smoothstep(.3,.7,textureLod(uPhoto,uv+vec2(.022,-.03),2.).a);
  float life=fract(r3*7.+uTime*(.035+.05*r1));
  float stray=step(1.-uStray,r2*outline)*step(.62,r1)*uDrift*(1.-uBurst);
  float t=max(gone,stray*life);
  if(m<.35||t<=0.){ gl_Position=vec4(2.); gl_PointSize=0.; col=vec4(0.); return; }

  vec2 q=uv*4.+uTime*.05;
  vec2 swirl=vec2(noise(q+3.)-.5,noise(q+31.)-.5);
  float ease=t*t*(3.-2.*t);
  float depth=(r3-.4)*ease*1.5;
  vec2 p=uCentre+(uv-.5)*uSize+uTilt;
  vec2 fly=vec2(.62+r1*.8,-.22-r2*.45+(r3-.5)*.5)*ease+swirl*ease*1.3;
  p+=fly*uSize.x*.42;
  // Nearer points spread wider, which gives the cloud its depth.
  p+=(p-uRes*.5)*depth*.55+uPtr*depth*uRes.y*.09;
  gl_Position=vec4(p/uRes*2.-1.,0.,1.); gl_Position.y*=-1.;
  gl_PointSize=max(1.,uDot*(.7+r2*.9)*(1.+max(depth,0.)*2.4));
  vec4 near=textureLod(uPhoto,uv,3.); vec3 c=near.rgb/max(near.a,.2);
  float fade=smoothstep(0.,.06,t)*(1.-smoothstep(.55,1.,t));
  col=vec4(c*.96,fade*m);
}`;

const POINT_FRAG = `#version 300 es
precision mediump float;
in vec4 col; out vec4 o;
void main(){
  float d=length(gl_PointCoord-.5);
  float a=col.a*smoothstep(.5,.28,d);
  o=vec4(col.rgb*a,a);
}`;

type Loaded = { texture: WebGLTexture; aspect: number; bytes: number };

/** Pictures kept on the graphics card: enough for the one on show, the one leaving and the one next. */
const BUDGET = 40 * 1024 * 1024;
type Program = { id: WebGLProgram; at: Record<string, WebGLUniformLocation | null> };

const UNIFORMS = ["uRes", "uCentre", "uSize", "uTilt", "uPhoto", "uBurst", "uTint", "uGrid", "uPtr", "uTime", "uDot", "uDrift", "uStray"];

export class ParticleRenderer {
  private gl: WebGL2RenderingContext;
  private photo: Program;
  private points: Program;
  private shade: Program;
  private ready = new Map<string, Loaded>();
  private loading = new Map<string, Promise<void>>();
  private drawn = new Set<string>();
  private stop = new AbortController();
  private built = false;
  private closed = false;

  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL2 is not available");
    this.gl = gl;
    this.photo = this.program(PHOTO_VERT, PHOTO_FRAG);
    this.points = this.program(POINT_VERT, POINT_FRAG);
    this.shade = this.program(PHOTO_VERT, SHADE_FRAG);
    gl.bindVertexArray(gl.createVertexArray());
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  private program(vert: string, frag: string): Program {
    const gl = this.gl;
    const id = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(id, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(id);
    return { id, at: {} };
  }

  /**
   * True once the shaders are built. Browsers build them in the background, and
   * asking for the result too early would freeze the page until they are done.
   */
  isReady() {
    if (this.built) return true;
    const gl = this.gl;
    const all = [this.photo, this.points, this.shade];
    const later = gl.getExtension("KHR_parallel_shader_compile");
    if (later && !all.every((p) => gl.getProgramParameter(p.id, later.COMPLETION_STATUS_KHR))) return false;
    for (const p of all) {
      if (!gl.getProgramParameter(p.id, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p.id) ?? "Shader failed to compile");
      p.at = Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(p.id, n)]));
    }
    return (this.built = true);
  }

  /** Decodes away from the main thread, so scrolling stays smooth while a picture arrives. */
  private async fetchPicture(src: string) {
    const res = await fetch(src, { signal: this.stop.signal });
    if (!res.ok) throw new Error(`${src}: ${res.status}`);
    return createImageBitmap(await res.blob(), { premultiplyAlpha: "premultiply" });
  }

  private upload(bmp: ImageBitmap): Loaded {
    const gl = this.gl;
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, bmp);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const out = { texture, aspect: bmp.width / bmp.height, bytes: bmp.width * bmp.height * 5.33 };
    bmp.close();
    return out;
  }

  /** Frees the pictures shown longest ago until the rest fit the budget. */
  private tidy() {
    let used = 0;
    for (const t of this.ready.values()) used += t.bytes;
    for (const [key, t] of this.ready) {
      if (used <= BUDGET || this.ready.size <= 2) break;
      if (this.drawn.has(key)) continue;
      this.gl.deleteTexture(t.texture);
      this.ready.delete(key);
      used -= t.bytes;
    }
  }

  /** Loads the small picture first, then a sharper one where the screen can show it. */
  load(f: Figure, sharp: boolean): Promise<void> {
    if (this.ready.has(f.small)) return Promise.resolve();
    const busy = this.loading.get(f.small);
    if (busy) return busy;
    const job = this.fetchPicture(f.small)
      .then((bmp) => {
        if (this.closed) return bmp.close();
        this.ready.set(f.small, this.upload(bmp));
        this.tidy();
        if (sharp) void this.sharpen(f);
      })
      .finally(() => this.loading.delete(f.small));
    this.loading.set(f.small, job);
    return job;
  }

  private async sharpen(f: Figure) {
    try {
      const bmp = await this.fetchPicture(f.large);
      const old = this.ready.get(f.small);
      if (this.closed || !old) return bmp.close();
      this.ready.set(f.small, this.upload(bmp));
      this.gl.deleteTexture(old.texture);
      this.tidy();
    } catch {
      // The small picture stays.
    }
  }

  has(f: Figure) {
    return this.ready.has(f.small);
  }

  resize(width: number, height: number, dpr: number) {
    const w = Math.round(width * dpr);
    const h = Math.round(height * dpr);
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  clear() {
    this.drawn.clear();
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.gl.clearColor(0, 0, 0, 0);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT);
  }

  draw(f: Figure, place: Placement, o: { burst: number; time: number; dpr: number; pointer: [number, number]; tint: [number, number, number]; drift: number; points: number; floats: boolean }) {
    const t = this.ready.get(f.small);
    if (!t) return;
    this.drawn.add(f.small);
    const gl = this.gl;
    const { width: W, height: H } = this.canvas;
    const w = place.width * o.dpr;
    const h = w / t.aspect;
    const share = (p: Program) => {
      gl.useProgram(p.id);
      gl.uniform2f(p.at.uRes, W, H);
      gl.uniform2f(p.at.uCentre, place.x * o.dpr, place.y * o.dpr);
      gl.uniform2f(p.at.uSize, w, h);
      gl.uniform2f(p.at.uTilt, -o.pointer[0] * w * 0.012, -o.pointer[1] * w * 0.008);
      gl.uniform1i(p.at.uPhoto, 0);
      gl.uniform1f(p.at.uBurst, o.burst);
    };
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t.texture);

    if (o.burst < 0.7) {
      const p = this.shade.at;
      gl.useProgram(this.shade.id);
      gl.uniform2f(p.uRes, W, H);
      gl.uniform2f(p.uCentre, place.x * o.dpr, place.y * o.dpr + h * (o.floats ? 0.72 : 0.485));
      gl.uniform2f(p.uSize, w * (o.floats ? 0.8 : 1.08), w * (o.floats ? 0.07 : 0.11));
      gl.uniform2f(p.uTilt, 0, 0);
      gl.uniform1f(p.uBurst, (o.floats ? 0.3 : 0.7) * (1 - o.burst / 0.7));
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (o.burst < 0.995) {
      share(this.photo);
      gl.uniform3f(this.photo.at.uTint, ...o.tint);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (o.burst > 0.001 || o.drift > 0) {
      share(this.points);
      const p = this.points.at;
      // Point spacing follows the size on screen, so it looks as fine on a phone as on 4K.
      // A whole animal only sheds a few points from its edge, so it needs far fewer.
      const still = o.burst <= 0.001;
      const cols = Math.round(Math.min(Math.max(place.width / 1.9, 200), 520) * o.points * (still ? 0.45 : 1));
      const rows = Math.round(cols / t.aspect);
      gl.uniform2f(p.uGrid, cols, rows);
      gl.uniform2f(p.uPtr, o.pointer[0], o.pointer[1]);
      gl.uniform1f(p.uTime, o.time);
      gl.uniform1f(p.uDot, (w / cols) * (still ? 0.45 : 0.95));
      gl.uniform1f(p.uDrift, o.drift);
      gl.uniform1f(p.uStray, still ? 0.6 : 0.2);
      gl.drawArrays(gl.POINTS, 0, cols * rows);
    }
  }

  dispose() {
    this.closed = true;
    this.stop.abort();
    for (const t of this.ready.values()) this.gl.deleteTexture(t.texture);
    this.ready.clear();
    this.gl.deleteProgram(this.photo.id);
    this.gl.deleteProgram(this.points.id);
    this.gl.deleteProgram(this.shade.id);
    release(this.gl, this.canvas);
  }
}
