/**
 * Draws full-screen photographs with depth, a liquid transition between them,
 * and real refraction for any element marked `data-glass`.
 *
 * Plain WebGL2: everything is one full-screen triangle and one shader.
 */

export type Slide = {
  src: string;
  srcSmall: string;
  /** Subject position in the photo, 0 to 1 from the top left. */
  focal: [number, number];
  /** Where the subject should sit on a wide screen, 0 to 1 from the top left. */
  anchor: [number, number];
  zoom: number;
  /** How far the view may run past the side edges, where the photo is mirrored. Only for soft backgrounds. */
  bleed?: number;
  /** Which side to darken behind text: -1 left, 1 right. */
  shade: number;
};

const MAX_GLASS = 6;

const VERT = `#version 300 es
void main(){ vec2 p=vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position=vec4(p*2.-1.,0.,1.); }`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uA, uB;
uniform vec4 uWinA, uWinB;   // visible window of each photo: origin.xy, size.xy
uniform vec4 uSubA, uSubB;   // subject centre.xy, radius.xy in photo space
uniform vec2 uRes, uPtr;
uniform float uMix, uDpr, uShade;
uniform vec4 uRect[${MAX_GLASS}];
uniform vec2 uGlass[${MAX_GLASS}]; // radius, opacity
out vec4 o;

float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }

// The subject bulges toward the viewer, so it shifts against its background.
vec3 photo(sampler2D t, vec2 p, vec4 win, vec4 sub, float lod){
  vec2 uv=win.xy+p*win.zw;
  float d=1.-smoothstep(0.,1.,length((uv-sub.xy)/sub.zw));
  uv-=uPtr*(d-.3)*.03;
  uv=(uv-sub.xy)*(1.-d*.018*length(uPtr))+sub.xy;
  // Past the edge the photo mirrors, so blur toward the edge until the seam is invisible.
  if(win.x<0.) lod+=smoothstep(.09,-.01,uv.x)*5.5;
  if(win.x+win.z>1.) lod+=smoothstep(.91,1.01,uv.x)*5.5;
  return textureLod(t,uv,lod).rgb;
}

float gMask; vec2 gWarp;
vec3 scene(vec2 p, float lod){
  vec3 a=vec3(0.), b=vec3(0.);
  if(gMask<.999) a=photo(uA,p+gWarp*gMask,uWinA,uSubA,lod);
  if(gMask>.001) b=photo(uB,p-gWarp*(1.-gMask),uWinB,uSubB,lod);
  vec3 c=mix(a,b,gMask);
  float side=uShade>0.?p.x:1.-p.x;
  float s=smoothstep(.35,1.,side)*abs(uShade)*.5;
  s=max(s,smoothstep(.45,1.,p.y)*.62);
  s=max(s,smoothstep(.16,0.,p.y)*.4);
  return c*(1.-s);
}

float box(vec2 p, vec2 h, float r){ vec2 q=abs(p)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }

void main(){
  vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y), p=px/uRes;
  float asp=uRes.x/uRes.y;

  gMask=0.; gWarp=vec2(0.);
  if(uMix>0.){
    vec2 q=vec2(p.x*asp,p.y);
    float n=noise(q*2.2)*.65+noise(q*5.+7.)*.35;
    float e=uMix*1.7-.35;
    gMask=smoothstep(-.22,.22,e-(p.y*.0+(1.-p.y)*.55+n*.45));
    float edge=gMask*(1.-gMask)*4.;
    gWarp=(vec2(noise(q*3.+3.),noise(q*3.+19.))-.5)*edge*.16;
  }

  vec3 c=scene(p,0.);

  for(int i=0;i<${MAX_GLASS};i++){
    float op=uGlass[i].y; if(op<=.01) continue;
    vec4 r=uRect[i]; vec2 h=r.zw*.5, l=px-r.xy-h;
    float rad=min(uGlass[i].x,min(h.x,h.y));
    float d=box(l,h,rad);
    c*=1.-.28*op*exp(-max(d,0.)/(16.*uDpr))*step(0.,d);
    if(d>1.) continue;
    vec2 e=vec2(1.,0.);
    vec2 n=normalize(vec2(box(l+e.xy,h,rad)-box(l-e.xy,h,rad),box(l+e.yx,h,rad)-box(l-e.yx,h,rad))+1e-5);
    float band=min(36.*uDpr,min(h.x,h.y)*.9);
    float t=clamp(1.+d/band,0.,1.);
    float bend=1.-sqrt(max(0.,1.-t*t*.98));
    vec2 off=-n*bend*band*1.9/uRes;
    float lod=mix(4.6,1.2,t*t);
    vec2 j=vec2(11.*uDpr*(1.-t*t))/uRes;
    // Frosted centre: a few spread taps hide the blocks in low mip levels.
    vec3 g=vec3(0.);
    g+=scene(p+off+j*vec2(.9,.35),lod); g+=scene(p+off+j*vec2(-.35,.9),lod);
    g+=scene(p+off+j*vec2(-.9,-.35),lod); g+=scene(p+off+j*vec2(.35,-.9),lod);
    g*=.25;
    // Clear rim: red and blue bend by different amounts.
    if(t>.3){
      vec3 rim=vec3(scene(p+off*.9,lod).r,scene(p+off,lod).g,scene(p+off*1.12,lod).b);
      g=mix(g,rim,smoothstep(.3,.8,t));
    }
    g=mix(g,vec3(.035,.05,.045),mix(.36,.06,t*t*t));
    float light=dot(n,normalize(vec2(-.55,-.85)+uPtr*.35));
    float line=smoothstep(-2.4*uDpr,-.6*uDpr,d);
    g+=line*(pow(max(light,0.),1.5)*.7+pow(max(-light,0.),2.)*.32+.06);
    g+=pow(t,5.)*max(light,0.)*.1;
    c=mix(c,g,op*smoothstep(1.,-1.,d));
  }
  c+=(hash(px+uMix)-.5)/200.;
  o=vec4(c,1.);
}`;

type Tex = { tex: WebGLTexture; aspect: number };

export class GlassRenderer {
  private gl: WebGL2RenderingContext;
  private prog: WebGLProgram;
  private loc: Record<string, WebGLUniformLocation | null> = {};
  private tex = new Map<number, Tex>();
  private pending = new Set<number>();
  private failed = new Set<number>();
  private dead = false;
  private small: boolean;
  private rects = new Float32Array(MAX_GLASS * 4);
  private glass = new Float32Array(MAX_GLASS * 2);

  constructor(
    private canvas: HTMLCanvasElement,
    private slides: Slide[],
    private onLoad: () => void,
  ) {
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL2 is not available");
    this.gl = gl;
    this.small = Math.max(innerWidth, innerHeight) * Math.min(devicePixelRatio, 2) < 1500;
    this.prog = this.build();
    gl.useProgram(this.prog);
    gl.bindVertexArray(gl.createVertexArray());
    for (const n of ["uA", "uB", "uWinA", "uWinB", "uSubA", "uSubB", "uRes", "uPtr", "uMix", "uDpr", "uShade", "uRect", "uGlass"])
      this.loc[n] = gl.getUniformLocation(this.prog, n);
    gl.uniform1i(this.loc.uA, 0);
    gl.uniform1i(this.loc.uB, 1);
  }

  private build() {
    const gl = this.gl;
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(prog, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost())
        throw new Error(gl.getShaderInfoLog(s) ?? "Shader failed to compile");
    }
    gl.linkProgram(prog);
    return prog;
  }

  /** Loads one photo. Photos far from the current one are dropped to save memory. */
  private async load(i: number) {
    if (i < 0 || i >= this.slides.length || this.tex.has(i) || this.pending.has(i) || this.failed.has(i)) return;
    this.pending.add(i);
    try {
      const img = new Image();
      img.src = this.small ? this.slides[i].srcSmall : this.slides[i].src;
      await img.decode();
      if (this.dead) return;
      const gl = this.gl;
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
      this.tex.set(i, { tex, aspect: img.naturalWidth / img.naturalHeight });
      this.onLoad();
    } catch {
      this.failed.add(i);
    } finally {
      this.pending.delete(i);
    }
  }

  private frame(i: number, t: Tex, side: "A" | "B") {
    const s = this.slides[i];
    const screen = this.canvas.width / this.canvas.height;
    const tall = screen < 0.9;
    const zoom = tall ? 1 : s.zoom;
    const w = (screen > t.aspect ? 1 : screen / t.aspect) / zoom;
    const h = (screen > t.aspect ? t.aspect / screen : 1) / zoom;
    const anchor = tall ? [0.5, 0.34] : s.anchor;
    const clamp = (v: number, size: number, over = 0) => Math.min(Math.max(v, -over), 1 - size + over);
    this.gl.uniform4f(this.loc["uWin" + side], clamp(s.focal[0] - anchor[0] * w, w, tall ? 0 : s.bleed), clamp(s.focal[1] - anchor[1] * h, h), w, h);
    this.gl.uniform4f(this.loc["uSub" + side], s.focal[0], s.focal[1], 0.38, 0.6);
  }

  /** Draws one frame. Returns false until the first photo is ready. */
  draw(position: number, mix: number, pointer: [number, number], panels: HTMLElement[]) {
    const gl = this.gl;
    const last = this.slides.length - 1;
    const i = Math.min(Math.floor(position), last);
    const near = mix > 0.5 ? i + 1 : i;
    void this.load(near);
    if (this.tex.has(near)) {
      void this.load(near + 1);
      void this.load(near - 1);
    }
    for (const [k, t] of this.tex)
      if (Math.abs(k - near) > 2) {
        gl.deleteTexture(t.tex);
        this.tex.delete(k);
      }

    let a = this.tex.get(i);
    let b = this.tex.get(Math.min(i + 1, last));
    if (!a && !b) return false;
    // While one side is still loading, hold the other rather than flash black.
    let ia = i;
    let ib = Math.min(i + 1, last);
    if (!a) { a = b!; ia = ib; }
    if (!b) { b = a; ib = ia; }

    const dpr = Math.min(devicePixelRatio, innerWidth < 800 ? 1.5 : 1.75);
    const box = this.canvas.getBoundingClientRect();
    const W = Math.round(box.width * dpr);
    const H = Math.round(box.height * dpr);
    if (!W || !H) return false;
    if (this.canvas.width !== W || this.canvas.height !== H) {
      this.canvas.width = W;
      this.canvas.height = H;
    }
    gl.viewport(0, 0, W, H);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, a.tex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, b!.tex);
    this.frame(ia, a, "A");
    this.frame(ib, b!, "B");

    this.glass.fill(0);
    let k = 0;
    for (const el of panels) {
      if (k === MAX_GLASS) break;
      const op = Number(el.dataset.glass || 1);
      if (op < 0.01) continue;
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      this.rects.set([(r.left - box.left) * dpr, (r.top - box.top) * dpr, r.width * dpr, r.height * dpr], k * 4);
      this.glass.set([Number(el.dataset.radius || 28) * dpr, op], k * 2);
      k++;
    }
    gl.uniform4fv(this.loc.uRect, this.rects);
    gl.uniform2fv(this.loc.uGlass, this.glass);
    gl.uniform2f(this.loc.uRes, W, H);
    gl.uniform2f(this.loc.uPtr, pointer[0], pointer[1]);
    gl.uniform1f(this.loc.uMix, mix);
    gl.uniform1f(this.loc.uDpr, dpr);
    const tall = W / H < 0.9;
    const shade = this.slides[ia].shade * (1 - mix) + this.slides[ib].shade * mix;
    gl.uniform1f(this.loc.uShade, tall ? 0 : shade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  }

  dispose() {
    this.dead = true;
    for (const t of this.tex.values()) this.gl.deleteTexture(t.tex);
    this.tex.clear();
    this.gl.deleteProgram(this.prog);
  }
}
