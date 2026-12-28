'use client';
import {useState} from 'react';
import {Mail,MessageCircle,Phone} from 'lucide-react';
import {money,projectAdminSchema,projectStatuses,validationMessage,whatsappNumber,type Entry} from '@nxtronics/shared';
import {platform,useRows,useSession} from '../shell';

export function ContactActions({row}:{row:Entry}){
  const contact=row.contact;
  if(!contact)return null;
  const phone=contact.mobile.replace(/[^+\d]/g,'');
  const wa=whatsappNumber(contact.whatsapp||contact.mobile);
  const message='Hi '+contact.name+', this is NXTRONICS. I’m getting in touch about your request for "'+row.title+'". When would be a convenient time to discuss your requirements?';
  return <div className="actions contact-actions">
    <a className="button outline small" href={'tel:'+phone}><Phone size={15}/> Call</a>
    <a className="button outline small" href={'https://wa.me/'+wa+'?text='+encodeURIComponent(message)} target="_blank" rel="noreferrer"><MessageCircle size={15}/> WhatsApp</a>
    <a className="button outline small" href={'mailto:'+encodeURIComponent(contact.email)+'?subject='+encodeURIComponent('NXTRONICS request '+row.id)}><Mail size={15}/> Email</a>
  </div>;
}

export function BusinessOverview(){
  const customers=useRows('users',true).rows.filter(row=>row.title!=='nxtronicssolutions@gmail.com');
  const projects=useRows('projectRequests',true).rows;
  const hardware=useRows('hardwareRequests',true).rows.length+useRows('orders',true).rows.length;
  const printing=useRows('printRequests',true).rows;
  const internships=useRows('internshipApplications',true).rows.length+useRows('applications',true).rows.length;
  const tickets=useRows('supportTickets',true).rows;
  const payments=useRows('payments',true).rows;
  const active=projects.filter(row=>!row.archived);
  const summary=[
    ['Customers',customers.length],['New project requests',active.filter(row=>row.status==='Request submitted').length],
    ['Pending enquiries',active.filter(row=>['Under review','Customer contacted','Quotation sent'].includes(row.status??'')).length+tickets.filter(row=>!['Closed','Completed','Rejected'].includes(row.status??'')).length],
    ['Ongoing projects',active.filter(row=>['Quotation accepted','In progress','Testing'].includes(row.status??'')).length],
    ['Completed projects',projects.filter(row=>['Completed','Delivered'].includes(row.status??'')).length],
    ['Internship applications',internships],['Hardware requests',hardware],['3D print requests',printing.length],
    ['Confirmed project value',money(projects.reduce((sum,row)=>sum+(row.finalPrice??0),0))],
    ['Recorded payments',money(payments.reduce((sum,row)=>sum+(row.advance??0)+(row.remainingPayment??0),0))],
  ] as const;
  return <><div className="metrics">{summary.map(([label,value])=><div className="card metric" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
    {!!active.length&&<div className="card form-card status-chart"><h3>Project status</h3>{projectStatuses.map(status=>[status,active.filter(row=>row.status===status).length] as const).filter(([,count])=>count).map(([status,count])=><div key={status}><span>{status}</span><meter min={0} max={active.length} value={count}>{count}</meter><span>{count}</span></div>)}</div>}
  </>;
}

function csvValue(value:unknown){
  const raw=String(value??'');
  const protectedValue=/^[\s]*[=+\-@]|^[\t\r\n]/.test(raw)?"'"+raw:raw;
  return '"'+protectedValue.replaceAll('"','""')+'"';
}
function exportRows(rows:Entry[]){
  const header=['Request ID','Customer name','Mobile','WhatsApp','Email','College','Department','Year','City','Title','Description','Budget INR','Expected date','Submitted at','Status','Quotation INR','Final price INR'];
  const data=rows.map(row=>[row.id,row.contact?.name,row.contact?.mobile,row.contact?.whatsapp,row.contact?.email,row.contact?.institution,row.contact?.department,row.contact?.year,row.contact?.city,row.title,row.description,row.budget,row.expectedDate,row.createdAt,row.status,row.quotation,row.finalPrice]);
  const url=URL.createObjectURL(new Blob(['\ufeff',[header,...data].map(cells=>cells.map(csvValue).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='nxtronics-project-requests.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export function ProjectsAdmin(){
  const {rows,error,loading}=useRows('projectRequests',true);
  const [search,setSearch]=useState('');
  const [status,setStatus]=useState('');
  const [archived,setArchived]=useState(false);
  const [opened,setOpened]=useState('');
  const rowsShown=rows.filter(row=>Boolean(row.archived)===archived&&(!status||row.status===status)&&
    [row.id,row.title,row.description,row.contact?.name,row.contact?.mobile,row.contact?.email,row.contact?.institution,row.contact?.department].join(' ').toLowerCase().includes(search.trim().toLowerCase()))
    .sort((left,right)=>(right.createdAt??'').localeCompare(left.createdAt??''));
  const row=rows.find(item=>item.id===opened);
  if(row)return <ProjectEditor key={row.id} row={row} close={()=>setOpened('')}/>;
  return <>
    <div className="filters">
      <input aria-label="Search project requests" placeholder="Search by project, ID or customer" value={search} onChange={e=>setSearch(e.target.value)}/>
      <select aria-label="Filter project status" value={status} onChange={e=>setStatus(e.target.value)}><option value="">All statuses</option>{projectStatuses.map(value=><option key={value}>{value}</option>)}</select>
      <label className="check"><input type="checkbox" checked={archived} onChange={e=>setArchived(e.target.checked)}/> Archived</label>
      <button className="button outline small" onClick={()=>exportRows(rowsShown)} disabled={!rowsShown.length}>Export CSV</button>
    </div>
    {error&&<p role="alert">{error}</p>}{loading&&<p role="status">Loading project requests…</p>}
    {!loading&&!rowsShown.length&&<p>No project requests match these filters.</p>}
    {!!rowsShown.length&&<div className="card table-scroll"><table className="request-table"><thead><tr>{['Request','Customer','College and department','Budget','Expected date','Submitted','Status',''].map(value=><th key={value}>{value}</th>)}</tr></thead><tbody>
      {rowsShown.map(row=><tr key={row.id}><td><strong>{row.title}</strong><small>{row.id}</small><p>{row.description}</p></td><td>{row.contact?.name}<small>{row.contact?.mobile}</small><small>{row.contact?.email}</small></td><td>{row.contact?.institution}<small>{row.contact?.department}</small></td><td>{money(row.budget??0)}</td><td>{row.expectedDate}</td><td>{row.createdAt?new Date(row.createdAt).toLocaleString('en-IN'):''}</td><td><span className="pill">{row.status}</span></td><td><button className="button outline small" onClick={()=>setOpened(row.id)}>Open</button></td></tr>)}</tbody></table></div>}
  </>;
}

function ProjectEditor({row,close}:{row:Entry;close:()=>void}){
  const {user}=useSession();
  const privateRows=useRows('projectPrivate',true);
  const paymentRows=useRows('payments',true);
  const log=privateRows.rows.find(item=>item.id===row.id);
  const payment=paymentRows.rows.find(item=>item.id===row.id);
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  async function save(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();if(!user||busy)return;
    const data=new FormData(event.currentTarget);
    const value=(field:string)=>String(data.get(field)??'').trim();
    setBusy(true);setMessage('');
    try{
      const input=projectAdminSchema.parse({status:value('status'),quotation:Number(value('quotation')),finalPrice:Number(value('finalPrice')),deadline:value('deadline'),archived:data.has('archived'),advance:Number(value('advance')),remainingPayment:Number(value('remainingPayment')),notes:value('notes'),communication:value('communication')});
      await platform.updateProject(row,input,user);setMessage('Project request updated.');
    }catch(error){setMessage(validationMessage(error));}finally{setBusy(false);}
  }
  async function downloadReference(){
    try{
      const bytes=await platform.modelBytes(row.referencePath!);
      const url=URL.createObjectURL(new Blob([bytes]));
      const link=document.createElement('a');link.href=url;link.download=row.referenceName??'reference';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    }catch(error){setMessage(validationMessage(error));}
  }
  const fields=[
    ['Request ID',row.id],['Customer',row.contact?.name],['Phone',row.contact?.mobile],['WhatsApp',row.contact?.whatsapp],['Email',row.contact?.email],
    ['Institution',row.contact?.institution],['Department',row.contact?.department],['Year of study',row.contact?.year],['City',row.contact?.city],
    ['Service',row.category],['Description',row.description],['Requirements',row.requirements],['Hardware or software',row.technical],
    ['Budget',money(row.budget??0)],['Expected completion',row.expectedDate],['Team',row.team+' · '+row.teamSize],['Additional instructions',row.instructions],
    ['Submitted',row.createdAt?new Date(row.createdAt).toLocaleString('en-IN'):undefined],
  ];
  return <div className="records">
    <button className="text-link" onClick={close}>← Back to project requests</button>
    <div className="card form-card"><h3>{row.title}</h3><ContactActions row={row}/><dl className="form-grid project-detail">{fields.map(([key,value])=>value&&<div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
    {row.referencePath&&<button className="button outline" onClick={()=>void downloadReference()}>Download {row.referenceName??'reference'}</button>}</div>
    {(privateRows.error||paymentRows.error)&&<p role="alert">{privateRows.error||paymentRows.error}</p>}
    {!privateRows.loading&&!paymentRows.loading&&!privateRows.error&&!paymentRows.error&&<form key={row.id} className="card form-card" onSubmit={save}><h3>Manage request</h3>
      <div className="form-grid"><label>Status<select name="status" defaultValue={row.status}>{projectStatuses.map(value=><option key={value}>{value}</option>)}</select></label><label>Agreed deadline<input name="deadline" type="date" defaultValue={row.deadline}/></label>
        {([['quotation','Quotation',row.quotation],['finalPrice','Final project price',row.finalPrice],['advance','Advance received',payment?.advance],['remainingPayment','Remaining payment received',payment?.remainingPayment]] as const).map(([name,label,value])=><label key={name}>{label} (₹)<input name={name} type="number" min="0" max="100000000" step="0.01" defaultValue={value??0} required/></label>)}</div>
      <label>Private notes<textarea name="notes" defaultValue={log?.notes} maxLength={12000}/></label><label>Customer communication log<textarea name="communication" defaultValue={log?.communication} maxLength={12000}/></label>
      <label className="check"><input name="archived" type="checkbox" defaultChecked={row.archived}/> Archive request</label>
      <button className="button primary" disabled={busy}>{busy?'Saving…':'Save updates'}</button>
    </form>}{message&&<p role="status">{message}</p>}
  </div>;
}
