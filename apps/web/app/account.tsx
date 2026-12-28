'use client';
import Link from 'next/link';
import {useSearchParams} from 'next/navigation';
import {useState} from 'react';
import {money,type Entry,type PrivateCollection} from '@nxtronics/shared';
import {useRows,useSession} from './shell';
import {RequestForm} from './services';
import {Certificate} from './certificate';
import {Loading} from './store';

const tabs: [PrivateCollection,string][]=[['orders','Orders'],['printRequests','3D print requests'],['quotations','Quotations'],['applications','Applications'],['enrollments','Training'],['certificates','Certificates'],['notifications','Notifications'],['supportTickets','Support']];
export function Account(){
  const params=useSearchParams();
  const selected=tabs.find(([id])=>id===params.get('tab'))?.[0]??'orders';
  const {user,profile,loading,logout,update}=useSession();
  const {rows,error}=useRows(selected,true);
  const [notice,setNotice]=useState('');
  if(loading)return <div className="wrap page"><Loading/></div>;
  if(!user)return <div className="wrap page"><h1>Your account</h1><p>Sign in to manage your requests, profile and certificates.</p><Link className="button primary" href="/login">Sign in</Link></div>;
  return <div className="wrap page"><div className="section-header"><div><span className="eyebrow">CUSTOMER DASHBOARD</span><h1>Your account</h1><p>{user.email}</p></div><button className="button outline" onClick={()=>logout().catch(e=>setNotice(e.message))}>Sign out</button></div>
    <form className="card form-card compact" onSubmit={async event=>{event.preventDefault();const name=String(new FormData(event.currentTarget).get('name')).trim();try{await update({name});setNotice('Profile saved.');}catch(error){setNotice((error as Error).message);}}}>
      <label>Display name<input name="name" key={profile?.name??''} defaultValue={profile?.name} minLength={2} maxLength={100} required/></label><button className="button outline">Save profile</button>{notice&&<p role="status">{notice}</p>}
    </form>
    <div className="tabs">{tabs.map(([id,title])=><Link className={id===selected?'active':''} href={'/account?tab='+id} key={id}>{title}</Link>)}</div>
    {error&&<p role="alert">{error}</p>}
    <div className="records">{rows.map(row=><article key={row.id} className="card record"><div><strong>{row.title}</strong><p>{row.description}</p>{row.price!==undefined&&<p>{money(row.price)}</p>}{row.fileName&&<p>{row.fileName}</p>}{selected==='certificates'&&row.status==='Issued'&&<Certificate row={row}/>}</div><span className="pill">{row.status??'Received'}</span></article>)}</div>
    {!rows.length&&<p>No records yet.</p>}{selected==='supportTickets'&&<RequestForm collection="supportTickets" title="New support ticket"/>}
  </div>;
}
