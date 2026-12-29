/* Wet asphalt and GGX lighting adapted from palych65/hyper-realistic-3d-game-engine
   5e3137b, src/engine/shaders/{surface,common}.wgsl
MIT License

Copyright (c) 2026 palych65
Copyright (c) 2026 @matthewabides (https://x.com/matthewabides)

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/

// The hotel side of Ocean Drive gets rose light, the beach side gets cyan.
const STREET_LIGHT = `
vec3 lampColor(float d){return mix(vec3(.07,.72,1.),vec3(1.,.075,.32),step(10.,d));}
vec3 toLamp(int i,float m,float d,float y){
  return vec3(-(fract(m/22.+.5*float(i))-.5)*22.,3.92-y,d-(i==0?1.2:19.6));}
// GGX distribution, Smith visibility and Schlick Fresnel for the clear top coat.
// v and l both point away from the surface. a is roughness squared.
float coat(vec3 n,vec3 v,vec3 l,float a){
  float nl=dot(n,l);if(nl<=0.)return 0.;
  vec3 h=normalize(v+l);float nv=max(dot(n,v),.02),nh=clamp(dot(n,h),0.,1.);
  float a2=a*a,d=nh*nh*(a2-1.)+1.,ggx=a2/(3.141593*d*d);
  float k=a*.5,smith=.25/(mix(nl,1.,k)*mix(nv,1.,k));
  float f=.04+.96*pow(1.-clamp(dot(v,h),0.,1.),5.);
  return nl*f*min(ggx*smith,900.);}
vec3 lampShine(vec3 p,vec3 n,vec3 v,float a){
  float m=uLm.x+p.x,d=uLm.y-p.z;vec3 c=vec3(0.);
  if(uLamp>0.&&d>-16.&&d<44.)for(int i=0;i<2;i++){
    vec3 l=toLamp(i,m,d,p.y);float r=max(dot(l,l),.001);
    c+=lampColor(d-l.z)*coat(n,v,l*inversesqrt(r),a)*32./(r+2.);}
  return c*uLamp;}
`;

// Reuse the bay mirror while on land. Rough patches scatter the reflected
// light along the view, while pooled water shows a much sharper image.
const ASPHALT = `
uniform float uRoadMirror;
vec3 streetImage(vec2 slope,float rough){
  vec2 uv=gl_FragCoord.xy*uScr.xy+slope*.5/uTan;
  float lod=clamp(log2(1.+rough*uScr.z*.009),0.,4.);
  vec2 stepY=vec2(0.,rough*.032/uTan.y);
  vec3 c=vec3(0.);
  for(int i=-2;i<=2;i++){
    vec3 t=textureLod(uRf,uv+float(i)*stepY,lod).rgb;
    c+=untone(t)*(3.-abs(float(i)));}
  return c/9.;}
`;
const WET_ROAD = `
if(uWet>0.&&wet>0.){
  // Low spots fill first. Smaller stones break up the damp edge.
  float low=.52*n3+.30*n4+.13*n5+.05*vf(3,s,z,7,5,fp);
  float level=.36+.14*uWet;
  float pool=1.-smoothstep(level-.045,level+.015,low);
  float damp=1.-smoothstep(level-.03,level+.16,low);
  float film=uWet*wet;
  vec3 v=-unturn(s,normalize(vP));
  vec3 n=normalize(mix(gn,vec3(0.,1.,0.),pool));
  float f=1.-clamp(dot(n,v),0.,1.);
  float grit=vf(3,s,z,5,8,fp)-.5;
  float rough=mix(.88,.09,pool)*(.88+.48*grit);
  float refl=film*(.085+.85*f*f*f)*mix(.38+.26*damp,.98,pool);
  col*=1.-film*damp*.58;
  col+=film*lampShine(F3,n,v,mix(.24,.065,pool));
  if(uRoadMirror>.5){
    vec2 slope=vec2(n5-.5+grit,n4-.5+grit*2.)*rough*vec2(.012,.056);
    col=mix(col,streetImage(slope,rough),refl);
  }else A=1.-refl;
}`;

// A projecting sign, packed sideways into the unused blue channel of the
// corresponding rooftop name. One instance shows both faces of the sign.
function bladeSign(ctx, row, width, hotel, instances) {
  const { n, s, d, h, g } = hotel;
  if (d > 60 || h < 7 || !/hotel/i.test(n)) return;
  const name = n.replace(/\b(the|hotel)\b/gi, '').replace(/\s/g, '').toUpperCase();
  const label = h > 9 && name.length >= 4 && name.length <= 10 ? name : 'HOTEL';
  const length = 154 + 66 * label.length;
  ctx.save(); ctx.translate(0, (row + 1) * width); ctx.rotate(-Math.PI / 2);
  ctx.strokeStyle = '#00f'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(6, 5, width - 12, length - 10, 26); ctx.stroke();
  ctx.fillStyle = '#00f'; ctx.textAlign = 'center'; ctx.font = 'bold 61px Jost, sans-serif';
  for (let i = 0; i < label.length; i++) ctx.fillText(label[i], width / 2, 111 + 66 * i, width - 28);
  // Striped sun above the letters, double chevron below.
  ctx.save(); ctx.beginPath(); ctx.arc(width / 2, 43, 23, 0, TAU); ctx.clip();
  ctx.fillRect(0, 20, width, 22);
  for (let y = 45; y < 66; y += 7) ctx.fillRect(0, y, width, 4);
  ctx.restore(); ctx.lineWidth = 5;
  for (const y of [length - 54, length - 36]) {
    ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(width / 2, y + 13); ctx.lineTo(width - 20, y); ctx.stroke();
  }
  ctx.restore();
  instances.push(s, d, 3.5, Math.min(h - 3.1, 10), length / width, row, fr(g * 3.7), 1);
}
