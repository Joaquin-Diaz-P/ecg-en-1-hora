// Mapa didáctico de llegada. Cada región se activa con el primer frente
// que la alcanza. El límite entre dos regiones extingue los frentes al chocar.
// Los orígenes y retrasos varían entre ciclos y cierran el bucle de la tira.
export const atrialField = `
uniform float atrialPattern, atrialPeriod;
float atrialHash(float n) {
  vec3 h=fract(vec3(n)*vec3(.1031,.1030,.0973));
  h+=dot(h,h.yzx+33.33);
  return fract((h.x+h.y)*h.z);
}
float fibrillatory(vec2 p, float clockTime){
  float cycles=floor(atrialPeriod*5.8+.5);
  float t=clockTime*cycles/atrialPeriod;
  float strength=0.;
  for(int j=0;j<2;j++){
    float n=floor(t)-float(j);
    float seed=mod(n,cycles)*13.;
    vec2 q=p+vec2(9.*sin(.042*p.y+seed),10.*sin(.033*p.x-seed));
    float first=3.;
    for(int i=0;i<5;i++){
      float k=seed+float(i)*2.;
      vec2 source=vec2(68.+float(i)*82.+57.*atrialHash(k),334.+86.*atrialHash(k+1.));
      float arrival=.76*atrialHash(k+12.)+length((q-source)*vec2(1.,1.24))*.006;
      first=min(first,arrival);
    }
    float age=t-n-first;
    strength=max(strength,1.-smoothstep(.01,.052,abs(age))+
       .38*smoothstep(-.01,.055,age)*(1.-smoothstep(.07,.3,age)));
  }
  return strength;
}
float flutterFront(vec2 p,float t){
  // Ascenso septal, descenso lateral y retorno inferior alrededor del anillo.
  vec2 q=(p-vec2(132.,397.))/vec2(66.,50.);
  float arrival=fract((.47-atan(q.y,q.x))/6.2831853);
  float right=fract(t-arrival+.5)-.5;
  float left=fract(t-.20-distance(p,vec2(178.,361.))*.0022+.5)-.5;
  float waveR=(1.-smoothstep(.02,.085,abs(right)))*(1.-smoothstep(.4,1.,abs(length(q)-1.)));
  float waveL=(1.-smoothstep(.016,.062,abs(left)))*smoothstep(174.,216.,p.x);
  return max(waveR,waveL);
}
`
