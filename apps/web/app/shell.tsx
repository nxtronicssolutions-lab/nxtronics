'use client';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {createContext,useContext,useEffect,useState} from 'react';
import {getAuth,onIdTokenChanged,signOut} from 'firebase/auth';
import {CircuitBoard, Smartphone, ShoppingBag, UserRound, Moon, Sun, Menu, X, ArrowUpRight} from 'lucide-react';
import {makePlatform,identity,demoIdentity,type Identity,type Collection,type Entry} from '@nxtronics/shared';

const mode=process.env.NEXT_PUBLIC_MODE;
const demoMode=mode==='demo'||(!mode&&process.env.NODE_ENV==='development');
export const platform = makePlatform(demoMode?'demo':'firebase',{
  get:async key=>typeof window==='undefined'?null:localStorage.getItem(key),
  set:async (key,value)=>{localStorage.setItem(key,value);},
},{
  apiKey:process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain:process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId:process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket:process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  appId:process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  messagingSenderId:process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  measurementId:process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
},getAuth,process.env.NEXT_PUBLIC_FIREBASE_STORAGE_ENABLED==='true',
  process.env.NODE_ENV==='development'&&process.env.NEXT_PUBLIC_FIREBASE_EMULATORS==='true');

const Session = createContext({user:null as Identity|null,loading:true,profile:undefined as Entry|undefined,
  demo:(_admin:boolean)=>{},logout:async()=>{},update:async (_value:Partial<Entry>)=>{}});
export const useSession=()=>useContext(Session);

export function useRows(name:Collection, scoped=false) {
  const {user}=useSession();
  const [state,set]=useState<{name:Collection; uid?:string; rows:Entry[]; error:string}>();
  const owner=scoped?user:undefined;
  useEffect(()=>{
    if(scoped&&!owner) return;
    return platform.watch(name,rows=>set({name,uid:owner?.uid,rows,error:''}),error=>set({name,uid:owner?.uid,rows:[],error:error.message}),owner??undefined);
  },[name,owner,scoped]);
  const current=state?.name===name&&state.uid===owner?.uid;
  return {rows:current?state.rows:[],error:current?state.error:'',loading:!current};
}

export function Brand() {
  return <Link className="brand" href="/"><span className="brand-icon"><CircuitBoard size={22}/></span><span>NXT<span>RONICS</span></span></Link>;
}

export function Shell({children}:{children:React.ReactNode}) {
  const [user,setUser]=useState<Identity|null>(null);
  const [profile,setProfile]=useState<Entry>();
  const [loading,setLoading]=useState(true);
  const [light,setLight]=useState(false);
  const [open,setOpen]=useState(false);
  const path=usePathname();
  useEffect(()=>{
    const value=localStorage.getItem('nx-theme')==='light';
    setLight(value);
    if(platform.auth) return onIdTokenChanged(platform.auth,async current=>{
      try {setUser(current?await identity(current):null);} catch {setUser(null);} finally {setLoading(false);}
    });
    if(platform.mode==='demo'){
      const role=localStorage.getItem('nx-session');
      if(role) setUser(demoIdentity(role==='admin'));
    }
    setLoading(false);
  },[]);
  useEffect(()=>{
    if(!user) return;
    void platform.ensureProfile(user).catch(()=>{});
    return platform.watch('users',rows=>setProfile(rows.find(row=>row.id===user.uid)),()=>{},user);
  },[user]);
  useEffect(()=>{
    if(!platform.app||!process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID)return;
    void import('firebase/analytics').then(async ({getAnalytics,isSupported})=>{if(platform.app&&await isSupported())getAnalytics(platform.app);}).catch(()=>{});
  },[]);
  useEffect(()=>{document.documentElement.dataset.theme=light?'light':'dark';},[light]);
  const settings={
    user,loading,profile:profile?.id===user?.uid?profile:undefined,
    demo:(admin:boolean)=>{
      if(platform.mode!=='demo') return;
      localStorage.setItem('nx-session',admin?'admin':'customer');
      setUser(demoIdentity(admin));
    },
    logout:async()=>{
      if(platform.auth) await signOut(platform.auth);
      else localStorage.removeItem('nx-session');
      setProfile(undefined);setUser(null);
    },
    update:async(value:Partial<Entry>)=>{
      if(!user) throw Error('Sign in to continue.');
      const saved=await platform.save('users',{title:user.email,id:user.uid,ownerId:user.uid,...value},user);
      setProfile(current=>({...current,...saved}));
    },
  };
  return <Session.Provider value={settings}>
    <header className="site-header"><div className="wrap nav">
      <Brand/><nav className={open?'site-nav open':'site-nav'} aria-label="Main navigation">
        {[['Home','/'],['Marketplace','/store'],['3D Printing','/printing'],['Internships','/internships'],['Projects','/projects'],['Submit Project','/submit-project'],['Android app','/download']].map(([label,href])=><Link key={href} href={href} className={(path===href?'active ':'')+(href==='/download'?'mobile-download':'')} onClick={()=>setOpen(false)}>{label}</Link>)}
      </nav>
      <div className="nav-tools">
        <button className="icon-button theme" aria-label="Toggle color theme" onClick={()=>{localStorage.setItem('nx-theme',light?'dark':'light');setLight(!light);}}>{light?<Moon size={18}/>:<Sun size={18}/>}</button>
        <Link className="icon-button" aria-label="Cart" href="/cart"><ShoppingBag size={18}/>{Object.values(settings.profile?.cart??{}).some(Boolean)&&<i/>}</Link>
        <Link className="icon-button account" aria-label="Account" href="/account"><UserRound size={18}/></Link>
        <Link className="button small download-nav" href="/download"><Smartphone size={16}/> Android App</Link>
        <button className="icon-button menu" aria-label="Toggle navigation" onClick={()=>setOpen(!open)}>{open?<X size={20}/>:<Menu size={20}/>}</button>
      </div>
    </div></header>
    <main>{children}</main>
    <footer><div className="wrap footer-layout"><div><Brand/><p>From Ideas to Innovation.</p></div><div><Link href="/verify">Verify a certificate <ArrowUpRight size={15}/></Link><Link href="/account?tab=supportTickets">Customer support <ArrowUpRight size={15}/></Link><Link href="/admin/login">Admin portal <ArrowUpRight size={15}/></Link></div></div></footer>
    </Session.Provider>;
}
