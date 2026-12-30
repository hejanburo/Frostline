// Yaratıkları ana iş parçacığını durdurmadan yontar
import {build} from './bestiary.js';
onmessage=e=>{const{id,k}=e.data;try{const g=build(id,k),a={},T=[];for(const n in g.attributes){const x=g.attributes[n];a[n]=[x.array,x.itemSize,x.normalized];T.push(x.array.buffer)}T.push(g.index.array.buffer);const s=g.boundingSphere;postMessage({id,a,i:g.index.array,s:[s.center.x,s.center.y,s.center.z,s.radius]},T)}catch(x){postMessage({id,err:String(x)})}};
