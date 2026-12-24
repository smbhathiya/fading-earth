/**
 * Draws a cut-out photograph that can break apart into points of light and
 * form again, each point taking its colour from the photo.
 *
 * Plain WebGL2, two draw calls: the sharp photo, and the points.
 */

export type Figure = {
  src: string;
  srcSmall: string;
  /** Greyscale cut-out: white is the animal. */
  mask: string;
};

export type Placement = {
  /** Centre of the photo, in CSS pixels from the top left of the canvas. */
  x: number;
  y: number;
  /** Width of the photo in CSS pixels. */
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
// Fades where the photo itself ends, so a cropped body never stops at a hard line.
float edge(vec2 uv, vec4 fade){ vec4 f=max(fade,1e-4);
  return smoothstep(0.,f.x,uv.x)*smoothstep(0.,f.y,1.-uv.x)*smoothstep(0.,f.z,uv.y)*smoothstep(0.,f.w,1.-uv.y); }
// 0 to 1: when each part of the animal lets go. The side facing away goes first.
float order(vec2 uv){ return (noise(uv*vec2(9.,6.))*.45+noise(uv*vec2(38.,26.))*.2+(1.-uv.x)*.35); }`;

const PHOTO_FRAG = `#version 300 es
precision highp float;
uniform sampler2D uPhoto, uMask;
uniform float uBurst;
uniform vec3 uTint;
uniform vec4 uFade;
in vec2 uv; out vec4 o;
${NOISE}
void main(){
  float a=texture(uMask,uv).r*edge(uv,uFade);
  float k=order(uv), e=uBurst*1.25-.12;
  float keep=smoothstep(e-.015,e+.05,k);
  vec3 c=texture(uPhoto,uv).rgb;
  float rim=keep*(1.-smoothstep(e+.03,e+.075,k))*step(.001,uBurst);
  c+=uTint*rim*.45;
  a*=keep;
  o=vec4(c*a,a);
}`;

const POINT_VERT = `#version 300 es
precision highp float;
uniform sampler2D uPhoto, uMask;
uniform vec2 uRes, uCentre, uSize, uTilt, uGrid, uPtr;
uniform float uBurst, uTime, uDot, uDrift;
uniform vec4 uFade;
out vec4 col;
${NOISE}
void main(){
  float id=float(gl_VertexID);
  vec2 cell=vec2(mod(id,uGrid.x),floor(id/uGrid.x));
  float r1=hash(cell+.17), r2=hash(cell+7.31), r3=hash(cell+19.7);
  vec2 uv=(cell+vec2(r1,r2))/uGrid;
  float m=textureLod(uMask,uv,0.).r*edge(uv,uFade);
  float k=order(uv), e=uBurst*1.25-.12;
  float gone=clamp((e-k)*2.2+.12,0.,1.)*step(.001,uBurst);

  // A few points are always leaving from the outline, even when the animal is whole.
  float outline=1.-smoothstep(.3,.7,textureLod(uMask,uv+vec2(.022,-.03),2.).r);
  float life=fract(r3*7.+uTime*(.035+.05*r1));
  float stray=step(.8,r2*outline)*step(.62,r1)*uDrift*(1.-uBurst);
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
  vec3 c=textureLod(uPhoto,uv,3.).rgb;
  float fade=smoothstep(0.,.06,t)*(1.-smoothstep(.55,1.,t));
  col=vec4(c*1.35+.05,fade*m);
}`;

const POINT_FRAG = `#version 300 es
precision mediump float;
in vec4 col; out vec4 o;
void main(){
  float d=length(gl_PointCoord-.5);
  float a=col.a*smoothstep(.5,.28,d);
  o=vec4(col.rgb*a,a*.6);
}`;

type Loaded = { photo: WebGLTexture; mask: WebGLTexture; aspect: number };
type Program = { id: WebGLProgram; at: Record<string, WebGLUniformLocation | null> };

const UNIFORMS = ["uRes", "uCentre", "uSize", "uTilt", "uPhoto", "uMask", "uBurst", "uTint", "uGrid", "uPtr", "uTime", "uDot", "uDrift", "uFade"];

export class ParticleRenderer {
  private gl: WebGL2RenderingContext;
  private photo: Program;
  private points: Program;
  private ready = new Map<string, Loaded>();
  private loading = new Map<string, Promise<void>>();
  private closed = false;

  constructor(private canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL2 is not available");
    this.gl = gl;
    this.photo = this.program(PHOTO_VERT, PHOTO_FRAG);
    this.points = this.program(POINT_VERT, POINT_FRAG);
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
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost())
        throw new Error(gl.getShaderInfoLog(s) ?? "Shader failed to compile");
      gl.attachShader(id, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(id);
    return { id, at: Object.fromEntries(UNIFORMS.map((n) => [n, gl.getUniformLocation(id, n)])) };
  }

  private texture(img: HTMLImageElement) {
    const gl = this.gl;
    const t = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  /** Loads a figure once. Keeps only the most recent few in memory. */
  load(f: Figure, shownAt: number): Promise<void> {
    if (this.ready.has(f.src)) return Promise.resolve();
    const busy = this.loading.get(f.src);
    if (busy) return busy;
    const fetchImage = async (src: string) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      return img;
    };
    const job = Promise.all([fetchImage(f.srcSmall), fetchImage(f.mask)])
      .then(([photo, mask]) => {
        if (this.closed) return;
        this.ready.set(f.src, { photo: this.texture(photo), mask: this.texture(mask), aspect: photo.naturalWidth / photo.naturalHeight });
        while (this.ready.size > 5) {
          const [oldest, t] = this.ready.entries().next().value!;
          this.gl.deleteTexture(t.photo);
          this.gl.deleteTexture(t.mask);
          this.ready.delete(oldest);
        }
        // Start with the light photo, then sharpen on screens that can show it.
        if (shownAt > 1500)
          fetchImage(f.src).then((sharp) => {
            const t = this.ready.get(f.src);
            if (this.closed || !t) return;
            const old = t.photo;
            t.photo = this.texture(sharp);
            this.gl.deleteTexture(old);
          }).catch(() => {});
      })
      .finally(() => this.loading.delete(f.src));
    this.loading.set(f.src, job);
    return job;
  }

  has(f: Figure) {
    return this.ready.has(f.src);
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
    this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    this.gl.clearColor(0, 0, 0, 0);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT);
  }

  draw(f: Figure, place: Placement, o: { burst: number; time: number; dpr: number; pointer: [number, number]; tint: [number, number, number]; drift: number; fade: [number, number, number, number] }) {
    const t = this.ready.get(f.src);
    if (!t) return;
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
      gl.uniform1i(p.at.uMask, 1);
      gl.uniform1f(p.at.uBurst, o.burst);
      gl.uniform4f(p.at.uFade, ...o.fade);
    };
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t.photo);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, t.mask);

    if (o.burst < 0.995) {
      share(this.photo);
      gl.uniform3f(this.photo.at.uTint, ...o.tint);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (o.burst > 0.001 || o.drift > 0) {
      share(this.points);
      const p = this.points.at;
      // Point spacing follows the size on screen, so it looks as fine on a phone as on 4K.
      const cols = Math.round(Math.min(Math.max(place.width / 2.6, 220), 560));
      const rows = Math.round(cols / t.aspect);
      gl.uniform2f(p.uGrid, cols, rows);
      gl.uniform2f(p.uPtr, o.pointer[0], o.pointer[1]);
      gl.uniform1f(p.uTime, o.time);
      gl.uniform1f(p.uDot, (w / cols) * 0.95);
      gl.uniform1f(p.uDrift, o.drift);
      gl.drawArrays(gl.POINTS, 0, cols * rows);
    }
  }

  dispose() {
    this.closed = true;
    for (const t of this.ready.values()) {
      this.gl.deleteTexture(t.photo);
      this.gl.deleteTexture(t.mask);
    }
    this.ready.clear();
    this.gl.deleteProgram(this.photo.id);
    this.gl.deleteProgram(this.points.id);
  }
}
