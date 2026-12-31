// İskelet: poz model uzayında çözülür (FK + iki kemikli IK), sonra yerel dönüşümlere çevrilir.
import * as THREE from '../../vendor/three.module.js';
const V=THREE.Vector3,Q=THREE.Quaternion,M4=THREE.Matrix4;const t1=new V,t2=new V,t3=new V,ma=new M4,mb=new M4,qa=new Q;
const basis=(m,d,ref)=>{t1.copy(d).normalize();t2.copy(ref).addScaledVector(t1,-t1.dot(ref));if(t2.lengthSq()<1e-6)t2.set(0,0,1).addScaledVector(t1,-t1.z);t2.normalize();t3.crossVectors(t1,t2);return m.makeBasis(t1,t2,t3)};
export class Rig{
  // def: {ad:{p:ebeveyn,at:[x,y,z],to:[x,y,z],w:etki yarıçapı}}
  constructor(def){this.def=def;this.names=Object.keys(def);this.seg={};this.b={};this.P={};this.W={};this.len={};this.dir={};
    for(const n of this.names){const d=def[n],b=new THREE.Bone();b.name=n;const p=d.p?def[d.p].at:[0,0,0];b.position.set(d.at[0]-p[0],d.at[1]-p[1],d.at[2]-p[2]);this.b[n]=b;if(d.p)this.b[d.p].add(b);else this.root=b;
      this.seg[n]={seg:[...d.at,...d.to,d.w||1]};this.P[n]=new V(...d.at);this.W[n]=new Q;this.dir[n]=new V(...d.to).sub(new V(...d.at));this.len[n]=this.dir[n].length();this.dir[n].normalize()}
    this.off={};for(const n of this.names)this.off[n]=this.b[n].position.clone();this.X=new V(1,0,0)}
  mesh(geo,mat){this.root.updateMatrixWorld(true);const m=new THREE.SkinnedMesh(geo,mat);m.add(this.root);m.bind(new THREE.Skeleton(this.names.map(n=>this.b[n])));const q=geo.boundingSphere;if(q)m.boundingSphere=new THREE.Sphere(q.center.clone(),q.radius*1.8);else m.frustumCulled=false;m.castShadow=true;m.receiveShadow=true;return m}
  place(n){const p=this.def[n].p;if(p)this.P[n].copy(this.off[n]).applyQuaternion(this.W[p]).add(this.P[p]);return this.P[n]}
  rot(n,x,y,z,rel=true){this.place(n);const p=this.def[n].p;this.W[n].setFromEuler(new THREE.Euler(x,y,z,'YXZ'));if(rel&&p)this.W[n].premultiply(this.W[p]);return this}
  aim(n,dir,ref=this.X,refT=ref){this.place(n);basis(ma,this.dir[n],ref);basis(mb,dir,refT);this.W[n].setFromRotationMatrix(mb.multiply(ma.invert()));return this}
  // iki kemikli IK; pole: diz/dirsek yönü (model uzayı)
  ik(a,b,T,pole,ref){this.place(a);const A=this.P[a],l1=this.len[a],l2=this.len[b],d=new V().subVectors(T,A);let D=d.length();const mx=(l1+l2)*.998;if(D>mx){d.multiplyScalar(mx/D);D=mx}const x=(l1*l1-l2*l2+D*D)/(2*D),h=Math.sqrt(Math.max(l1*l1-x*x,0));d.divideScalar(D);
    const pl=pole.clone().addScaledVector(d,-pole.dot(d)).normalize(),K=A.clone().addScaledVector(d,x).addScaledVector(pl,h),E=A.clone().addScaledVector(d,D);const hinge=new V().crossVectors(d,pl);const r0=ref||this.X;if(hinge.dot(r0)<0)hinge.negate();
    this.aim(a,t1.clone().subVectors(K,A),r0,hinge);this.aim(b,new V().subVectors(E,K),r0,hinge);return E}
  apply(){for(const n of this.names){const p=this.def[n].p,b=this.b[n];if(p){b.quaternion.copy(qa.copy(this.W[p]).invert()).multiply(this.W[n])}else{b.quaternion.copy(this.W[n]);b.position.copy(this.P[n])}}}
}
