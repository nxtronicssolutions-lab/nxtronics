'use client';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {useState} from 'react';
import {ArrowRight,UploadCloud,GraduationCap,Layers3,Wrench} from 'lucide-react';
import {colors,materials,defaultRates,estimate,money,printSchema,profileInput,requestSchema,validationMessage,validModel,type Entry,type PrivateCollection} from '@nxtronics/shared';
import {platform,useRows,useSession} from './shell';
import {Loading} from './store';
import {ContactFields,contactFrom} from './project-form';
const ModelPreview=dynamic(()=>import('./model-preview').then(module=>module.ModelPreview),{ssr:false});

export function RequestForm({collection,title,reference,requestReference,print=false,label='Submit request'}:{collection:PrivateCollection;title:string;reference?:string;requestReference?:string;print?:boolean;label?:string}){
  const {user,loading,profile}=useSession();
  const hardware=collection==='hardwareRequests';
  const student=collection==='internshipApplications';
  const contactNeeded=hardware||student||print;
  const {rows:rates}=useRows('settings');
  const [file,setFile]=useState<File>();
  const [material,setMaterial]=useState('PLA');
  const [weight,setWeight]=useState('');
  const [quantity,setQuantity]=useState('1');
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  const [custom,setCustom]=useState(false);
  const rate=rates.find(row=>row.id===material)?.price??defaultRates[material];
  async function submit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!user||busy)return;
    const form=event.currentTarget;
    const data=new FormData(form);
    setBusy(true);setNotice('');
    try{
      const basic=requestSchema.parse({title:reference?title:data.get('title')??title,description:data.get('description')});
      let entry:Partial<Entry>&{title:string}={...basic,reference:reference??requestReference,ownerId:user.uid,status:'Submitted'};
      if(contactNeeded)entry.contact=contactFrom(data);
      if(hardware){
        const count=Number(data.get('quantity'));
        if(!Number.isInteger(count)||count<1||count>10000)throw Error('Enter a quantity between 1 and 10,000.');
        entry.quantity=count;
      }
      if(student){
        const preferredDuration=String(data.get('preferredDuration')??'').trim();
        const skills=String(data.get('skills')??'').trim();
        if(!preferredDuration||!skills)throw Error('Enter your preferred duration and relevant skills.');
        entry.preferredDuration=preferredDuration;
        entry.skills=skills;
      }
      if(print){
        if(platform.assetsEnabled&&!custom&&!file)throw Error('Choose a model file or request custom modelling.');
        entry={...entry,...printSchema.parse({...basic,material,color:data.get('color'),weight:Number(weight),quantity:Number(quantity)}),...(file?await platform.model({name:file.name,bytes:await file.arrayBuffer()},user):{})};
      }
      await platform.save(collection,entry,user);
      setNotice('Submitted. You can track this request in your account.');
      form.reset();setFile(undefined);setWeight('');setQuantity('1');setMaterial('PLA');
    }catch(error){setNotice(validationMessage(error));}finally{setBusy(false);}
  }
  return <form onSubmit={submit} className="form-card card">
    {contactNeeded&&<ContactFields key={profile?.contact?.email??user?.uid} contact={profileInput(profile?.contact,user?.email)} student={student}/>}
    {hardware&&<label>Quantity<input name="quantity" type="number" min="1" max="10000" required/></label>}
    {student&&<><label>Preferred duration<input name="preferredDuration" maxLength={120} required/></label><label>Relevant skills<textarea name="skills" maxLength={3000} required/></label></>}
    {!reference&&<label>{print?'Request name':'Subject'}<input name="title" required minLength={3} maxLength={160} placeholder={title}/></label>}
    {print&&<>
      <label className="check"><input type="checkbox" checked={custom} onChange={e=>{setCustom(e.target.checked);setFile(undefined);}}/> Request custom 3D modelling</label>
      {!platform.assetsEnabled&&<p className="note">Add the model dimensions and a shareable reference link in Details. The team will contact you to arrange file transfer.</p>}
      {platform.assetsEnabled&&!custom&&<><label className="upload"><UploadCloud size={26}/><span>{file?.name??'Choose a model file'}</span><small>STL, OBJ or 3MF · up to 20 MB</small><input type="file" accept=".stl,.obj,.3mf" onChange={event=>{
        const selected=event.target.files?.[0];
        setNotice(selected&&!validModel(selected.name,selected.size)?'Choose a supported model file up to 20 MB.':'');
        setFile(selected&&validModel(selected.name,selected.size)?selected:undefined);
      }}/></label>{file&&<ModelPreview key={file.name+file.lastModified} file={file}/>}</>}
      <div className="form-grid"><label>Material<select value={material} onChange={e=>setMaterial(e.target.value)}>{materials.map(item=><option key={item}>{item}</option>)}</select></label><label>Colour<select name="color">{colors.map(item=><option key={item}>{item}</option>)}</select></label><label>Estimated weight per unit (g)<input type="number" min="0" max="50000" step="0.01" value={weight} onChange={e=>setWeight(e.target.value)}/></label><label>Quantity<input type="number" min="1" max="1000" value={quantity} onChange={e=>setQuantity(e.target.value)} required/></label></div>
      <p className="note">Estimated material cost {money(estimate(Number(weight),Number(quantity),rate))} at {money(rate)}/g. Final pricing follows a model review.</p>
    </>}
    <label>{student?'Background and goals':'Details'}<textarea name="description" required minLength={5} maxLength={5000} placeholder={print?'Dimensions, finish, and any special requirements':'Tell us what you need'}/></label>
    {user?<button className="button primary" disabled={busy}>{label} <ArrowRight size={17}/></button>:!loading&&<Link className="button primary" href="/login">Sign in to submit</Link>}
    {notice&&<p role="status" className="note">{notice}</p>}
  </form>;
}
export function Printing(){
  return <div className="wrap page"><div className="split"><div><span className="eyebrow"><Layers3 size={17}/> DIGITAL FABRICATION</span><h1>3D printing services</h1><p>Upload a model or ask us to help design one. Choose your material and finish, then request a final quotation.</p><img className="service-photo" src="/images/printing.webp" alt="3D printer creating a blue prototype"/></div><RequestForm collection="printRequests" title="3D printing request" print label="Request quotation"/></div></div>;
}
export function Programs({projects=false}:{projects?:boolean}){
  const [training,setTraining]=useState(false);
  const [active,setActive]=useState<Entry>();
  const collection=projects?'projects':training?'trainingPrograms':'internships';
  const {rows,error,loading}=useRows(collection);
  return <div className="wrap page"><span className="eyebrow">{projects?<Wrench size={17}/>:<GraduationCap size={18}/>} {projects?'ENGINEERING SERVICES':'LEARN BY BUILDING'}</span><h1>{projects?'Project development':'Internships & training'}</h1><p>{projects?'Work with us on electronics, software and custom prototypes.':'Explore programmes for school, diploma and college students from a range of disciplines.'}</p>
    {!projects&&<div className="tabs"><button className={!training?'active':''} onClick={()=>{setTraining(false);setActive(undefined);}}>Internships</button><button className={training?'active':''} onClick={()=>{setTraining(true);setActive(undefined);}}>Training programmes</button></div>}
    {error&&<p role="alert">{error}</p>}<div className="grid3">{loading?<Loading/>:rows.map(row=><article className="card service-card" key={row.id}><h3>{row.title}</h3>{row.category&&<p>{row.category} · {row.duration}</p>}<p>{row.description}</p>{row.resource&&/^https:\/\//.test(row.resource)&&<a className="text-link" href={row.resource}>Learning resources</a>}<button className="button outline" onClick={()=>setActive(row)}>{projects?'Discuss project':training?'Enrol':'Apply'} <ArrowRight size={16}/></button></article>)}</div>
    {active&&<section className="section"><h2>{active.title}</h2><RequestForm key={active.id} collection={projects?'supportTickets':'internshipApplications'} title={active.title} reference={active.id} label={projects?'Send enquiry':training?'Request enrolment':'Submit application'}/></section>}
  </div>;
}
