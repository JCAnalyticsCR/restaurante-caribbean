/* Cielo del atardecer, luz de estudio y agua oscura con reflejo real */
import {
  Scene, Mesh, SphereGeometry, PlaneGeometry, ShaderMaterial, BackSide, Color, Vector2, Vector3, Vector4, Matrix4, Plane, PerspectiveCamera, WebGLRenderTarget, HalfFloatType,
  LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, DataTexture, PMREMGenerator, MeshStandardMaterial
} from 'three';

const FONDO = -9; // donde el mar se une con el cielo
const NOCHE = new Color('#15202B');

/* ---------- salida ----------
   El renderer trabaja en lineal y sin tone mapping; cada material hace al final su paso de película (ACES) a sRGB.
   Así el reflejo, que se guarda en lineal, usa los MISMOS programas que la pantalla: se compila la mitad. */
export const uFinal = { value: 1 };
const EXPO = 0.95;
const COLOR = 0.74; // saturación final de toda la escena: 1 es la original, 0 es gris
const SALIDA = /* glsl */`
  uniform float uFinal;
  vec3 salida(vec3 c){
    if(uFinal<.5)return c;
    c*=${(EXPO / 0.6).toFixed(4)};
    c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c;
    c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);
    c=clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c,0.,1.);
    c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,${COLOR});
    return mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(.41666))-.055,step(vec3(.0031308),c));
  }`;
const alCompilar = (s) => { s.uniforms.uFinal = uFinal; s.fragmentShader = SALIDA + '\n' + s.fragmentShader.replace('#include <colorspace_fragment>', 'gl_FragColor.rgb=salida(gl_FragColor.rgb);'); };
export const conSalida = (m) => { m.onBeforeCompile = alCompilar; return m; };
export const material = (o) => conSalida(new MeshStandardMaterial(o));

/* ---------- entorno: ventanal cálido, cielo azul noche y horizonte encendido ---------- */
export function entorno(renderer) {
  const e = new Scene(), m = new ShaderMaterial({
    side: BackSide, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;
      float caja(vec3 n,vec3 c,float a,float b){return smoothstep(a,b,dot(n,normalize(c)));}
      void main(){vec3 n=normalize(d);float h=n.y;
        vec3 c=mix(vec3(.16,.13,.27),vec3(.035,.05,.15),smoothstep(0.,.7,h));
        c+=vec3(3.,1.05,.3)*exp(-abs(h)*5.)*pow(max(-n.z,0.),2.);
        c=mix(c,vec3(.012,.05,.07),smoothstep(.02,-.12,h));
        c+=vec3(8.,5.9,4.)*caja(n,vec3(-.75,.62,.55),.86,.94);
        c+=vec3(1.5,1.15,.9)*caja(n,vec3(.1,.35,1.),.55,.98);
        c+=vec3(.5,.75,1.7)*caja(n,vec3(1.,.4,.35),.8,.95);
        gl_FragColor=vec4(c,1.);}`
  });
  const g = new SphereGeometry(10, 48, 32); e.add(new Mesh(g, m));
  const pm = new PMREMGenerator(renderer), r = pm.fromScene(e, 0, 0.1, 50); pm.dispose(); g.dispose(); m.dispose(); return r;
}

/* ---------- cielo: solo el resplandor; arriba y a los lados es transparente ---------- */
const FRAG_CIELO = SALIDA + /* glsl */`
  uniform vec3 uSol;uniform vec2 uAbre;uniform float uT;uniform float uAlto;varying vec3 vP;
  float az(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(az(i),az(i+vec2(1,0)),f.x),mix(az(i+vec2(0,1)),az(i+vec2(1,1)),f.x),f.y);}
  float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.28+vn(p*4.3+3.)*.17;}
  void main(){
    float y=max(vP.y,0.),dx=(vP.x-uSol.x);
    float lat=exp(-pow(abs(dx)/uAbre.x,2.2));
    float d=length(vec2(dx,vP.y-uSol.y));
    float e1=.95*exp(-pow(y/(uAbre.y*1.12),2.4))*(.3+.7*lat)*exp(-pow(abs(dx)/(uAbre.x*2.1),4.));
    float e2=exp(-pow(y/(uAbre.y*.78),1.35))*lat;
    float e3=exp(-y/(uAbre.y*.3))*lat*lat;
    vec3 c=vec3(.05,.042,.07);
    c=mix(c,vec3(.36,.135,.085),e2);c=mix(c,vec3(.95,.46,.18),e3*.85);
    /* nubes bajas, alargadas */
    float n=fbm(vec2(vP.x*.22+uT*.004,y*1.7)),nb=smoothstep(.47,.74,n)*smoothstep(.25,.9,y)*exp(-pow(y/(uAbre.y*1.15),4.));
    c=mix(c,mix(vec3(.06,.04,.06),vec3(.68,.31,.17),smoothstep(.75,.5,n)*e2),nb*.8);
    /* halo y sol */
    float R=uSol.z;c+=vec3(.8,.25,.05)*exp(-max(d-R,0.)/(R*.7))*.8*(1.-nb*.5);
    float s=smoothstep(R+.015,R-.015,d);vec3 cs=mix(vec3(1.35,.58,.17),vec3(2.2,1.32,.5),smoothstep(-.2,1.3,(vP.y-uSol.y)/R+.35));
    c=mix(c,cs,s*(1.-.72*nb*smoothstep(.55,.7,n)));
    float a=1.-(1.-e1)*(1.-e2)*(1.-e3);a=max(a,max(s,.9*exp(-max(d-R,0.)/(R*1.1))));
    /* arriba se apaga siempre antes del borde, para unirse con la barra sin corte */
    if(uFinal>.5)a*=max(1.-smoothstep(.72,1.,gl_FragCoord.y/uAlto),s);
    gl_FragColor=vec4(c,a);
    gl_FragColor.rgb=salida(gl_FragColor.rgb);
    gl_FragColor.rgb+=(az(gl_FragCoord.xy)-.5)/170.;
  }`;
export function cielo(uT) {
  const u = { uSol: { value: new Vector3() }, uAbre: { value: new Vector2() }, uT, uFinal, uAlto: { value: 1 } };
  const g = new PlaneGeometry(80, 22); g.translate(0, 11 - 0.02, FONDO - 0.05);
  const m = new Mesh(g, new ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: FRAG_CIELO }));
  m.frustumCulled = false; m.userData.u = u; return m;
}

/* ---------- ondas: normales en mosaico, sumando senos de frecuencia entera ---------- */
function ondas() {
  const N = 128, a = new Uint8Array(N * N * 4), S = []; let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 34; i++) { const fx = Math.round((r() * 2 - 1) * 13), fy = Math.round((r() * 2 - 1) * 13), f = Math.hypot(fx, fy); if (f > 1) S.push([fx, fy, r() * 6.283, 1 / Math.pow(f, 1.15)]); }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let dx = 0, dy = 0; for (const [fx, fy, p, A] of S) { const c = Math.cos((fx * x + fy * y) / N * 6.283185 + p) * A; dx += c * fx; dy += c * fy; }
    const i = (y * N + x) * 4; a[i] = 128 + Math.max(-127, Math.min(127, dx * 13)); a[i + 1] = 128 + Math.max(-127, Math.min(127, dy * 13)); a[i + 3] = 255;
  }
  const t = new DataTexture(a, N, N); t.wrapS = t.wrapT = RepeatWrapping; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

const FRAG_MAR = SALIDA + /* glsl */`
  uniform sampler2D uR,uN;uniform mat4 uM;uniform float uT;uniform vec3 uI;uniform vec3 uSol;uniform vec2 uAbre;uniform vec3 uBorde;uniform vec2 uPie;varying vec3 vP;
  float az(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
  void main(){
    vec2 q=vP.xz*vec2(.62,1.);
    vec2 n=(texture2D(uN,q*.075+vec2(uT*.006,uT*.004)).xy-.502)+.8*(texture2D(uN,q*.19+vec2(-uT*.011,uT*.008)).xy-.502)+.55*(texture2D(uN,q.yx*.43+vec2(uT*.017,-uT*.013)).xy-.502);
    float lejos=smoothstep(4.,${FONDO.toFixed(1)},vP.z);
    vec4 p=uM*vec4(vP,1.);vec2 uv=p.xy/p.w;
    vec2 dd=n*vec2(.022,.075)*mix(1.,.55,lejos);
    vec3 r=texture2D(uR,uv+dd).rgb*.6+texture2D(uR,uv+dd*1.9).rgb*.4;
    r=min(r,vec3(4.));r*=mix(vec3(.5,.62,.66),vec3(1.),lejos);
    vec3 v=normalize(cameraPosition-vP),N=normalize(vec3(-n.x*.55,1.,-n.y*.75));
    float F=.05+.95*pow(1.-max(dot(N,v),0.),3.2);F=clamp(F*1.25+.10*lejos,0.,.92);
    /* cuerpo del agua: petróleo hondo, más claro cerca */
    float cr=.5+.5*clamp(n.y*2.2,-1.,1.);
    vec3 b=mix(vec3(.0035,.052,.082),vec3(.006,.105,.145),cr);b=mix(b,vec3(.012,.022,.062),lejos*.85);
    /* apoyo del plato en el agua */
    float s=length(vP.xz-uI.xy)-uI.z;b*=1.-.6*exp(-max(s,0.)*2.2);
    vec3 c=mix(b,r,F);
    /* destellos del sol, sueltos y solo en su camino */
    float cam=exp(-pow(abs(vP.x-uSol.x)/(1.1+.16*(vP.z+9.)),2.));
    float g=texture2D(uN,q*vec2(.55,.95)+vec2(uT*.02,uT*.011)).y+texture2D(uN,q*vec2(.7,1.3)-vec2(uT*.013,-uT*.016)).x;
    c+=vec3(2.6,1.1,.3)*smoothstep(1.36,1.62,g)*cam*mix(.25,1.,lejos);
    /* bruma en la línea del horizonte */
    float lat=exp(-pow(abs(vP.x-uSol.x)/uAbre.x,2.2)),br=smoothstep(-6.6,-9.,vP.z);
    c=mix(c,mix(vec3(.03,.022,.07),vec3(.50,.23,.12),lat),br*.5);
    gl_FragColor=vec4(c,1.);
    gl_FragColor.rgb=salida(gl_FragColor.rgb);
    /* al pie termina en el color exacto de la sección siguiente, ya fuera del tone mapping */
    float k=1.-smoothstep(uPie.x,uPie.y,gl_FragCoord.y);
    gl_FragColor.rgb=mix(gl_FragColor.rgb+(az(gl_FragCoord.xy)-.5)/200.,uBorde,k);
  }`;

export function mar(uT, sol, colorAgua, escala) {
  const rt = new WebGLRenderTarget(4, 4, { type: HalfFloatType }), M = new Matrix4(), uN = ondas(), sr = new Color(colorAgua).convertLinearToSRGB();
  const u = { uR: { value: rt.texture }, uN: { value: uN }, uM: { value: M }, uT, uFinal, uI: { value: new Vector3() }, uSol: sol.uSol, uAbre: sol.uAbre, uBorde: { value: new Vector3(sr.r, sr.g, sr.b) }, uPie: { value: new Vector2(1, 2) } };
  const g = new PlaneGeometry(80, 34); g.rotateX(-Math.PI / 2); g.translate(0, 0, FONDO + 17);
  const m = new Mesh(g, new ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: FRAG_MAR }));
  m.frustumCulled = false;
  /* reflejo plano: la escena vista desde debajo del agua, a menor resolución */
  const cam = new PerspectiveCamera(), dir = new Vector3(), pl = new Plane(), cl = new Vector4(), qq = new Vector4(), tam = new Vector2(), antes = new Color();
  function reflejar(renderer, escena, camara, ocultos) {
    renderer.getDrawingBufferSize(tam); const w = Math.max(2, Math.round(tam.x * escala)), h = Math.max(2, Math.round(tam.y * escala)); if (rt.width !== w || rt.height !== h) rt.setSize(w, h);
    camara.updateMatrixWorld(); camara.getWorldDirection(dir);
    cam.position.set(camara.position.x, -camara.position.y, camara.position.z); cam.up.set(0, 1, 0).applyQuaternion(camara.quaternion); cam.up.y *= -1;
    cam.lookAt(cam.position.x + dir.x, cam.position.y - dir.y, cam.position.z + dir.z); cam.near = camara.near; cam.far = camara.far; cam.updateMatrixWorld();
    const P = cam.projectionMatrix.copy(camara.projectionMatrix), E = P.elements; E[8] *= -1; // la cámara espejo ve izquierda y derecha al revés
    M.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(P).multiply(cam.matrixWorldInverse);
    /* plano de recorte oblicuo: nada bajo el agua entra al reflejo (Lengyel) */
    pl.normal.set(0, 1, 0); pl.constant = 0; pl.applyMatrix4(cam.matrixWorldInverse); cl.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant);
    qq.set((Math.sign(cl.x) + E[8]) / E[0], (Math.sign(cl.y) + E[9]) / E[5], -1, (1 + E[10]) / E[14]); cl.multiplyScalar(2 / cl.dot(qq)); E[2] = cl.x; E[6] = cl.y; E[10] = cl.z + 1; E[14] = cl.w;
    const al = renderer.getClearAlpha(); renderer.getClearColor(antes);
    uFinal.value = 0; m.visible = false; ocultos.forEach((o) => { o.visible = false; });
    renderer.setClearColor(NOCHE, 1); renderer.setRenderTarget(rt); renderer.clear(); renderer.render(escena, cam); renderer.setRenderTarget(null);
    renderer.setClearColor(antes, al); uFinal.value = 1; m.visible = true; ocultos.forEach((o) => { o.visible = true; });
  }
  return { malla: m, u, reflejar, soltar() { rt.dispose(); uN.dispose(); } };
}
