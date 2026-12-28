'use client';
import {useEffect,useRef,useState} from 'react';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {STLLoader} from 'three/addons/loaders/STLLoader.js';
import {OBJLoader} from 'three/addons/loaders/OBJLoader.js';
import {ThreeMFLoader} from 'three/addons/loaders/3MFLoader.js';

export function ModelPreview({file}:{file:File}){
  const host=useRef<HTMLDivElement>(null);
  const [error,setError]=useState('');
  useEffect(()=>{
    const node=host.current!;
    const scene=new THREE.Scene();
    scene.background=new THREE.Color('#0e1929');
    const camera=new THREE.PerspectiveCamera(45,1,0.01,100);
    camera.position.set(2,1.5,2);
    const material=new THREE.MeshStandardMaterial({color:'#36a8fa',roughness:0.6});
    let renderer:THREE.WebGLRenderer;
    try{renderer=new THREE.WebGLRenderer({antialias:true});}
    catch{setError('3D preview requires WebGL.');material.dispose();return;}
    const controls=new OrbitControls(camera,renderer.domElement);
    const resize=()=>{const width=node.clientWidth;renderer.setSize(width,245);camera.aspect=width/245;camera.updateProjectionMatrix();};
    const observer=new ResizeObserver(resize);
    node.appendChild(renderer.domElement);resize();observer.observe(node);
    scene.add(new THREE.HemisphereLight(0xffffff,0x334466,2.5));
    const light=new THREE.DirectionalLight(0xffffff,2);light.position.set(3,5,4);scene.add(light);
    let disposed=false;
    void (async()=>{
      const extension=file.name.split('.').pop()?.toLowerCase();
      const model=extension==='obj'?new OBJLoader().parse(await file.text())
        :extension==='3mf'?new ThreeMFLoader().parse(await file.arrayBuffer())
        :new THREE.Mesh(new STLLoader().parse(await file.arrayBuffer()),material);
      if(disposed)return;
      const box=new THREE.Box3().setFromObject(model);
      const size=box.getSize(new THREE.Vector3()).length();
      if(!Number.isFinite(size)||!size)throw Error('Invalid geometry');
      model.position.sub(box.getCenter(new THREE.Vector3()));
      const group=new THREE.Group();group.add(model);group.scale.setScalar(2/size);scene.add(group);
    })().catch(()=>{if(!disposed)setError('This model could not be previewed.');});
    renderer.setAnimationLoop(()=>{controls.update();renderer.render(scene,camera);});
    return ()=>{
      disposed=true;observer.disconnect();controls.dispose();renderer.setAnimationLoop(null);
      scene.traverse(object=>{if(object instanceof THREE.Mesh){object.geometry.dispose();for(const item of [object.material].flat())item.dispose();}});
      material.dispose();renderer.dispose();renderer.domElement.remove();
    };
  },[file]);
  return <><div className="model-preview" ref={host}/>{error&&<p role="status">{error}</p>}</>;
}
