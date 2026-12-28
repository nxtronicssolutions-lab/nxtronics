'use client';
import Link from 'next/link';
import {useState} from 'react';
import {newId,money,privateCollections,type Collection,type Entry} from '@nxtronics/shared';
import {platform,useRows,useSession} from '../shell';
import {Loading} from '../store';
import {BusinessOverview,ContactActions,ProjectsAdmin} from './projects';

const areas: [Collection,string][]=[
  ['projectRequests','Project requests'],['hardwareRequests','Hardware enquiries'],['internshipApplications','Internship submissions'],['products','Products'],['categories','Categories'],['inventory','Inventory'],['users','Customers'],['orders','Orders'],['printRequests','3D printing'],['quotations','Quotations'],['internships','Internships'],['applications','Applications'],['trainingPrograms','Training programmes'],['enrollments','Enrolments'],['projects','Project services'],['certificates','Certificates'],['supportTickets','Support'],['notifications','Notifications'],['settings','Business settings'],['auditLogs','Audit log'],
];
const queueStatus=['Submitted','In review','Approved','Rejected','In progress','Completed','Closed'];
function Editor({name,row,onDone}:{name:Collection;row?:Partial<Entry>;onDone:()=>void}){
  const {user}=useSession();
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  const hasOwner=privateCollections.some(collection=>collection===name);
  async function save(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!user||busy)return;
    const data=new FormData(event.currentTarget);
    const string=(field:string)=>String(data.get(field)??'').trim();
    const file=data.get('upload');
    setBusy(true);setNotice('');
    try {
      const title=string('title');
      if(title.length<3)throw Error('Enter a title with at least three characters.');
      const entry:Partial<Entry>&{title:string}={...row,title,description:string('description')};
      for(const key of ['category','duration','resource','status','ownerId','reference'] as const)if(data.has(key))entry[key]=string(key);
      for(const key of ['price','stock'] as const)if(data.has(key))entry[key]=Number(string(key));
      if(name==='products')entry.image=file instanceof File&&file.size?await platform.productImage({name:file.name,bytes:await file.arrayBuffer(),type:file.type},user):string('image');
      if(name==='certificates'&&!entry.reference)entry.reference=newId();
      if(name==='notifications')entry.status='Published';
      if(name==='settings'&&!entry.id)entry.id=string('settingId')||title;
      if(entry.id?.includes('/'))throw Error('The record ID cannot contain a slash.');
      await platform.save(name,entry,user);
      onDone();
    }catch(error){setNotice((error as Error).message);}finally{setBusy(false);}
  }
  return <form className="form-card card" onSubmit={save}>
    <h3>{row?.id?'Edit record':'New record'}</h3><label>Title<input name="title" required minLength={3} maxLength={160} defaultValue={row?.title}/></label>
    {name==='settings'&&!row?.id&&<label>Setting ID<input name="settingId" required maxLength={100} placeholder="PLA or home"/></label>}
    <label>Description<textarea name="description" maxLength={5000} defaultValue={row?.description}/></label>
    {hasOwner&&<><label>Customer ID<input name="ownerId" defaultValue={row?.ownerId} required maxLength={128}/></label><label>{name==='certificates'?'Verification code':'Related record ID'}<input name="reference" defaultValue={row?.reference} maxLength={100} readOnly={name==='certificates'&&Boolean(row?.reference)}/></label></>}
    {hasOwner&&name!=='notifications'&&<label>Status<select name="status" defaultValue={row?.status}>{(name==='certificates'?['Draft','Issued','Revoked']:name==='quotations'?['Draft','Approved','Rejected']:queueStatus).map(status=><option key={status}>{status}</option>)}</select></label>}
    {['products','quotations','settings'].includes(name)&&<label>{name==='settings'?'Rate (₹/g)':'Price (₹)'}<input type="number" min="0" max="100000000" step="0.01" name="price" required defaultValue={row?.price??0}/></label>}
    {['products','inventory'].includes(name)&&<label>Stock<input type="number" name="stock" min="0" step="1" required defaultValue={row?.stock??0}/></label>}
    {['products','internships','trainingPrograms'].includes(name)&&<label>{name==='products'?'Category':'Eligibility'}<input name="category" defaultValue={row?.category}/></label>}
    {['internships','trainingPrograms'].includes(name)&&<><label>Duration<input name="duration" defaultValue={row?.duration}/></label><label>Learning resource URL<input type="url" name="resource" defaultValue={row?.resource}/></label></>}
    {name==='products'&&<><label>Image URL<input name="image" defaultValue={row?.image}/></label>{platform.assetsEnabled&&<label>Upload product image<input type="file" name="upload" accept="image/png,image/jpeg,image/webp"/></label>}</>}
    <div className="actions"><button className="button primary" disabled={busy}>Save record</button><button className="button outline" type="button" onClick={onDone}>Cancel</button></div>{notice&&<p role="alert">{notice}</p>}
  </form>;
}
export default function Admin(){
  const {user,loading,logout}=useSession();
  const [tab,setTab]=useState<Collection>('projectRequests');
  const [editor,setEditor]=useState<Partial<Entry>>();
  const [notice,setNotice]=useState('');
  const {rows,error}=useRows(tab,true);
  const {rows:products}=useRows('products');
  if(loading)return <div className="wrap page"><Loading/></div>;
  if(!user?.admin)return <div className="wrap page"><h1>Administrator portal</h1><Link className="button primary" href="/admin/login">Administrator sign in</Link></div>;
  const inventory=tab==='inventory'?products:rows;
  async function remove(row:Entry){
    if(!user||!window.confirm('Delete '+row.title+'?'))return;
    try { await platform.remove(tab,row.id,user);setNotice('Record deleted.'); }
    catch(error){setNotice((error as Error).message);}
  }
  async function download(row:Entry){
    try{
      const bytes=await platform.modelBytes(row.filePath!);
      const url=URL.createObjectURL(new Blob([bytes]));const link=document.createElement('a');link.href=url;link.download=row.fileName??'model';link.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
    }catch(error){setNotice((error as Error).message);}
  }
  return <div className="wrap page"><div className="section-header"><div><span className="eyebrow">{platform.mode==='demo'?'DEMO BUSINESS PORTAL':'BUSINESS PORTAL'}</span><h1>Operations</h1><p>{user.email}</p></div><button className="button outline" onClick={()=>logout().catch(error=>setNotice(error.message))}>Sign out</button></div>
    <BusinessOverview/>
    <div className="admin-layout"><nav className="admin-nav" aria-label="Admin sections">{areas.map(([id,label])=><button key={id} className={tab===id?'active':''} onClick={()=>{setTab(id);setEditor(undefined);setNotice('');}}>{label}</button>)}</nav>
      <section><div className="section-header"><h2>{areas.find(([id])=>tab===id)?.[1]}</h2>{!editor&&!['projectRequests','hardwareRequests','internshipApplications','auditLogs','inventory','users','orders','printRequests','applications','enrollments','supportTickets'].includes(tab)&&<button className="button primary small" onClick={()=>setEditor({})}>Add record</button>}</div>
      {(error||notice)&&<p role="status">{notice||error}</p>}
      {tab==='projectRequests'?<ProjectsAdmin/>:editor?<Editor key={tab+editor.id} name={tab==='inventory'?'products':tab} row={editor} onDone={()=>setEditor(undefined)}/>:<div className="records">
       {inventory.map(row=><article className="card record" key={row.id}><div><strong>{row.title}</strong><p>{row.description}</p>{row.stock!==undefined&&<p>{row.stock} units in stock</p>}{row.price!==undefined&&<p>{money(row.price)}</p>}
        {row.items?.map(item=><p key={item.id}>{products.find(product=>product.id===item.id)?.title??item.id} × {item.quantity}</p>)}
        {row.material&&<p>{row.material} · {row.color} · {row.weight} g × {row.quantity}</p>}
        {row.quantity&&<p>Quantity {row.quantity}</p>}{row.fileName&&<p>{row.fileName} {row.filePath&&<button className="text-link" onClick={()=>download(row)}>Download model</button>}</p>}
        {row.contact&&<><p>{row.contact.name} ? {row.contact.mobile} ? {row.contact.email}</p><p>{row.contact.institution} ? {row.contact.department} ? {row.contact.year}</p><ContactActions row={row}/></>}{row.preferredDuration&&<p>Preferred duration {row.preferredDuration}</p>}{row.skills&&<p>Skills {row.skills}</p>}{row.ownerId&&<p className="note">Customer ID {row.ownerId}</p>}{tab==='users'&&<p className="note">{row.name} · {row.id}</p>}
        {row.reference&&<p className="note">{row.reference}</p>}{row.status&&<span className="pill">{row.status}</span>}
        </div><div className="actions">{tab==='printRequests'&&<button className="button outline small" onClick={()=>{setTab('quotations');setEditor({title:'Quotation for '+row.title,ownerId:row.ownerId,reference:row.id,status:'Draft'});}}>Create quote</button>}
        {tab!=='auditLogs'&&tab!=='users'&&<button className="button outline small" onClick={()=>setEditor(row)}>{tab==='inventory'?'Update stock':'Edit'}</button>}
        {['products','categories','internships','trainingPrograms','projects','certificates','notifications'].includes(tab)&&<button className="button outline small" onClick={()=>remove(row)}>Delete</button>}</div></article>)}
       {!inventory.length&&<p>No records yet.</p>}</div>}
      </section>
    </div>
  </div>;
}
