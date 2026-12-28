'use client';
import {useEffect,useState} from 'react';
import {Download,Smartphone} from 'lucide-react';
import {Qr} from '../certificate';
const configured=process.env.NEXT_PUBLIC_APK_URL??'';
const apk=/^https:\/\/[^\s]+$/.test(configured)?configured:'';
export default function Page(){
  const [url,set]=useState('');
  useEffect(()=>set(location.origin+'/download'),[]);
  return <div className="wrap page"><div className="split"><div><span className="eyebrow"><Smartphone size={18}/> NXTRONICS FOR ANDROID</span><h1>Download the Android app</h1><p>Shop components, request a 3D print and keep track of your orders, applications and quotations.</p>
    {apk?<a className="button primary" href={apk}><Download size={18}/> Download Android APK</a>:<p className="pill">APK release pending</p>}</div>
    <div className="card form-card"><h2>Install on Android</h2><ol><li>Open this page on your Android phone.</li><li>Download the APK when a release is available.</li><li>Open the downloaded file and follow Android’s installation prompts.</li></ol><Qr value={url} label="Open the NXTRONICS Android download page"/><p className="note">Scan to open this page on your phone.</p></div></div></div>;
}
