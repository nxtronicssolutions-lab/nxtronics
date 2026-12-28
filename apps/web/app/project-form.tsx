'use client';
import Link from 'next/link';
import {useState} from 'react';
import {ArrowRight} from 'lucide-react';
import {contactSchema,profileFields,profileInput,serviceCategories,validationMessage,type Contact} from '@nxtronics/shared';
import {platform,useSession} from './shell';

export function ContactFields({contact,student=false}:{contact:Contact;student?:boolean}){
  return <div className="form-grid">
    {profileFields.map(([field,label])=><label key={field}>{label}{field==='whatsapp'?' (if different)':''}
      <input name={field} defaultValue={contact[field]} type={field==='email'?'email':field==='mobile'||field==='whatsapp'?'tel':'text'} required={['name','mobile','email'].includes(field)||(student&&['institution','department','year'].includes(field))} maxLength={field==='email'?254:120}/></label>)}
  </div>;
}
export function contactFrom(form:FormData){
  return contactSchema.parse(Object.fromEntries(profileFields.map(([key])=>[key,String(form.get(key)??'').trim()])));
}
export function ProfileForm(){
  const {profile,user,update}=useSession();
  const [feedback,setFeedback]=useState('');
  const [busy,setBusy]=useState(false);
  const details=profileInput(profile?.contact,user?.email);
  return <form className="card form-card" onSubmit={async event=>{
    event.preventDefault();if(busy)return;setBusy(true);setFeedback('');
    try{const contact=contactFrom(new FormData(event.currentTarget));await update({name:contact.name,contact});setFeedback('Profile saved.');}
    catch(error){setFeedback(validationMessage(error));}finally{setBusy(false);}
  }}>
    <h2>Contact and student details</h2><ContactFields key={profile?.contact?.email??user?.uid} contact={details}/>
    <button className="button outline" disabled={busy}>Save profile</button>{feedback&&<p role="status">{feedback}</p>}
  </form>;
}
export function ProjectForm(){
  const {user,profile,loading}=useSession();
  const [team,setTeam]=useState('Individual');
  const [state,setState]=useState<{busy?:boolean;error?:string;id?:string}>({});
  async function submit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!user||state.busy)return;
    const form=new FormData(event.currentTarget);
    const value=(name:string)=>String(form.get(name)??'').trim();
    const attachment=form.get('attachment');
    setState({busy:true});
    try{
      const input={contact:contactFrom(form),title:value('title'),category:value('category'),description:value('description'),requirements:value('requirements'),technical:value('technical'),budget:Number(value('budget')),expectedDate:value('expectedDate'),team,teamSize:team==='Individual'?1:Number(value('teamSize')),instructions:value('instructions'),consent:form.has('consent')};
      const id=await platform.submitProject(input,user,attachment instanceof File&&attachment.size?{name:attachment.name,bytes:await attachment.arrayBuffer()}:undefined);
      setState({id});
    }catch(error){setState({error:validationMessage(error)});}
  }
  if(loading)return <p role="status">Loading your account…</p>;
  if(!user)return <div className="card form-card"><h2>Sign in to submit your project</h2><p>Your account lets you track progress and view quotations.</p><Link className="button primary" href="/login?next=project">Sign in or create an account</Link></div>;
  if(state.id)return <div className="card form-card" role="status"><h2>Project request submitted</h2><p>Request ID <strong>{state.id}</strong></p><Link className="button primary" href="/account?tab=projectRequests">Track your project</Link></div>;
  return <form className="card form-card" onSubmit={submit}>
    <h2>Your details</h2><ContactFields key={profile?.contact?.email??user.uid} contact={profileInput(profile?.contact,user.email)}/>
    <h2>Project details</h2>
    <div className="form-grid"><label>Project title<input name="title" required minLength={3} maxLength={160}/></label><label>Service category<select name="category" required><option value="">Choose a service</option>{serviceCategories.map(value=><option key={value}>{value}</option>)}</select></label></div>
    <label>Detailed project description<textarea name="description" required minLength={10} maxLength={5000}/></label>
    <label>Project requirements<textarea name="requirements" maxLength={3000}/></label>
    <label>Hardware or software requirements<textarea name="technical" maxLength={3000}/></label>
    <div className="form-grid"><label>Expected budget (₹)<input type="number" name="budget" required min="0" max="100000000" step="0.01"/></label><label>Expected completion date<input type="date" name="expectedDate" required/></label><label>Project type<select name="team" value={team} onChange={event=>setTeam(event.target.value)}><option>Individual</option><option>Group</option></select></label>{team==='Group'&&<label>Team members<input type="number" name="teamSize" min="2" max="100" required/></label>}</div>
    {platform.mode==='firebase'&&platform.assetsEnabled?<label>Reference document or image<input name="attachment" type="file" accept=".pdf,.png,.jpg,.jpeg,.webp"/></label>:<p className="note">Add reference details or a shareable link to the instructions.</p>}
    <label>Additional instructions<textarea name="instructions" maxLength={3000}/></label>
    <label className="check"><input type="checkbox" name="consent" required/> I agree that NXTRONICS may use these contact details to respond to my project request.</label>
    <button className="button primary" disabled={state.busy}>{state.busy?'Submitting…':'Submit Your Project'} <ArrowRight size={17}/></button>
    {state.error&&<p role="alert">{state.error}</p>}
  </form>;
}
