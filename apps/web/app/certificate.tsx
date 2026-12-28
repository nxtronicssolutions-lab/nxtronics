'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import {type Entry} from '@nxtronics/shared';
import {platform} from './shell';
export function Qr({value,label}:{value:string;label:string}){
  const [source,set]=useState('');
  useEffect(()=>{let active=true;if(value)void QRCode.toDataURL(value,{width:180,margin:2}).then(url=>{if(active)set(url);}).catch(()=>{});return()=>{active=false;};},[value]);
  return source?<img className="qr" src={source} alt={label} width={128} height={128}/>:null;
}
export function Certificate({row}:{row:Entry}){
  return row.reference?<div className="actions"><Link className="text-link" href={'/certificate/'+row.reference}>Open certificate</Link><Link className="text-link" href={'/verify?code='+row.reference}>Verify</Link></div>:null;
}
export function Verify({code='',printable=false}:{code?:string;printable?:boolean}){
  const [result,set]=useState<Entry>();
  const [notice,setNotice]=useState('');
  const [url,setUrl]=useState('');
  async function verify(value:string){
    set(undefined);setNotice('Checking…');
    try{const record=await platform.verify(value);set(record);setNotice(record?'Certificate verified.':'No issued certificate found.');setUrl(location.origin+'/verify?code='+encodeURIComponent(value));}
    catch{setNotice('Verification is temporarily unavailable.');}
  }
  useEffect(()=>{if(code)void verify(code);},[code]);
  return <div className="wrap page"><h1>{printable?'NXTRONICS certificate':'Verify a certificate'}</h1>
    {!printable&&<form className="card form-card compact" onSubmit={event=>{event.preventDefault();void verify(String(new FormData(event.currentTarget).get('code')).trim());}}><label>Verification code<input name="code" required minLength={4} maxLength={100} defaultValue={code}/></label><button className="button primary">Verify certificate</button></form>}
    {notice&&<p role="status">{notice}</p>}{result&&<div className="card certificate"><span className="eyebrow">NXTRONICS</span><h2>{result.title}</h2><p>Issued {result.createdAt?.slice(0,10)}</p><Qr value={url} label="Certificate verification QR code"/>{printable&&<button className="button outline no-print" onClick={()=>window.print()}>Print or save as PDF</button>}</div>}
  </div>;
}
