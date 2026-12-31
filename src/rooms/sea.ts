// The water and the sky over it: through a window, and all the way round.
import * as THREE from 'three';

/** Where the evening sun stands: low, a little west of south. */
export const SUN = new THREE.Vector3(5, 4.4, -13);

const sea = (m: THREE.ShaderMaterial) => { m.userData.kind = 'sea'; return m; };
export const windowMaterial = () => sea(new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 } },
      vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 v; uniform float t;
        float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){
          float hz=.5+sin(t*.45)*.006;
          vec3 c;
          if(v.y>hz){ float k=(v.y-hz)*2.4;
            c=mix(vec3(.95,.62,.34),vec3(.13,.27,.36),smoothstep(0.,.5,k));
            float cl=n(vec2(v.x*9.+t*.02,v.y*34.))*n(vec2(v.x*22.-t*.01,v.y*60.));
            c=mix(c,vec3(.86,.47,.36),smoothstep(.22,.6,cl)*(1.-k*.6));
          } else { float d=(hz-v.y)+.004;
            vec2 p=vec2((v.x-.5)/d*.6+t*.12,.5/d+t*.35);     // water slides past
            float w=n(p*vec2(1.2,1.))*.6+n(p*3.)*.4;
            c=mix(vec3(.02,.1,.14),vec3(.12,.34,.38),w);
            c+=vec3(.9,.5,.24)*smoothstep(.66,.85,w)*exp(-d*7.)*1.1;
          }
          gl_FragColor=vec4(pow(c,vec3(2.2))*1.1,1.); }`,
    }));
/** The water slides away towards the stern, which is at −z (−1) or +z (1), and the sun hangs a little to the west of it. */
export const openMaterial = (astern: 1 | -1) => sea(new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { t: { value: 0 } },
      vertexShader: 'varying vec3 w; void main(){ w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
      fragmentShader: `varying vec3 w; uniform float t;
        float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
        float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
        void main(){
          vec3 r=w-cameraPosition; float len=length(r.xz), el=r.y/len+sin(t*.45)*.006; vec2 a=r.xz/len*${-astern}.;
          vec2 S=normalize(vec2(${SUN.x.toFixed(3)},${SUN.z.toFixed(3)}));
          float facing=dot(a,S), across=a.x*S.y-a.y*S.x, west=smoothstep(-.3,1.,facing);
          float sun=length(vec2(across,el-.075))+step(facing,0.)*9.;
          vec3 c;
          if(el>0.){
            c=mix(mix(vec3(.62,.5,.5),vec3(.95,.62,.34),west),vec3(.13,.27,.36),smoothstep(0.,.62,el));
            c+=vec3(.5,.26,.08)*exp(-sun*5.);
            vec2 s=a/(el+.16)*1.15+vec2(t*.01,0.); s+=.8*vec2(n(s*1.3),n(s*1.7+7.));
            float cl=.6*n(s*vec2(1.,2.2))+.28*n(s*vec2(2.3,4.6)+3.)+.12*n(s*6.);
            c=mix(c,mix(vec3(.55,.42,.47),vec3(.88,.47,.34),west),smoothstep(.5,.78,cl)*.8);
            c=mix(c,vec3(1.,.76,.4),smoothstep(.05,.043,sun));
          } else { float d=.012-el;
            vec2 p=a/d*.9+vec2(0.,t*.35);
            float v=mix(.5,n(p*vec2(.8,1.3))*.6+n(p*vec2(2.2,3.4))*.4,smoothstep(.012,.07,d));
            c=mix(vec3(.02,.1,.14),vec3(.12,.34,.38),v);
            c=mix(c,mix(vec3(.3,.36,.4),vec3(.62,.45,.32),west),exp(-d*16.)*.55);
            c+=vec3(.9,.5,.24)*smoothstep(.62,.82,v)*exp(-d*4.)*.6*west;
            float road=exp(-pow(across/(.045+d*.16),2.))*step(0.,facing);
            c+=vec3(1.,.62,.28)*road*mix(.55,smoothstep(.4,.72,v),smoothstep(.0,.08,d))*exp(-d*2.2);
          }
          gl_FragColor=vec4(pow(c,vec3(2.2))*1.1,1.); }`,
    }));
