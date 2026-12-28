'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {createUserWithEmailAndPassword,GoogleAuthProvider,sendEmailVerification,sendPasswordResetEmail,signInWithEmailAndPassword,signInWithPopup,signOut} from 'firebase/auth';
import {identity} from '@nxtronics/shared';
import {platform,useSession} from './shell';
export function Login({admin=false,destination='/account'}:{admin?:boolean;destination?:string}){
  const {user,demo}=useSession();
  const router=useRouter();
  const [mode,setMode]=useState<'login'|'register'|'reset'>('login');
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  useEffect(()=>{if(user&&(!admin||user.admin))router.replace(admin?'/admin':destination);},[user,admin,router,destination]);
  async function submit(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const email=String(data.get('email'));
    const password=String(data.get('password'));
    await authenticate(async()=>{
      const auth=platform.auth!;
      if(mode==='reset'){await sendPasswordResetEmail(auth,email);setNotice('If an account exists, a password reset email will arrive shortly.');return;}
      if(mode==='register'){
        const result=await createUserWithEmailAndPassword(auth,email,password);
        void sendEmailVerification(result.user).catch(()=>{});
        return result;
      }
      return signInWithEmailAndPassword(auth,email,password);
    });
  }
  async function authenticate(action:()=>Promise<{user:NonNullable<NonNullable<typeof platform.auth>['currentUser']>}|void>){
    if(!platform.auth)return;
    setBusy(true);setNotice('');
    try{
      const result=await action();
      if(result&&admin&&!(await identity(result.user)).admin){
        if(result.user.email?.toLowerCase()==='nxtronicssolutions@gmail.com'&&!result.user.emailVerified)void sendEmailVerification(result.user).catch(()=>{});
        await signOut(platform.auth);setNotice('This account does not have administrator access.');
      }
    }catch{setNotice('Authentication could not be completed. Check your details and try again.');}
    finally{setBusy(false);}
  }
  return <div className="wrap page"><div className="card form-card login"><span className="eyebrow">{admin?'BUSINESS PORTAL':'CUSTOMER ACCOUNT'}</span><h1>{admin?'Admin sign in':mode==='register'?'Create account':mode==='reset'?'Reset password':'Sign in'}</h1>
    {platform.mode==='demo'?<><p>Demo mode uses sample data saved in this browser.</p><button className="button primary" onClick={()=>demo(admin)}>Continue as demo {admin?'administrator':'customer'}</button></>:platform.ready?<><form onSubmit={submit}>
      <label>Email<input name="email" type="email" autoComplete="email" required/></label>
      {mode!=='reset'&&<label>Password<input name="password" type="password" minLength={mode==='register'?6:1} autoComplete={mode==='register'?'new-password':'current-password'} required/></label>}
      <button className="button primary" disabled={busy}>{mode==='register'?'Register':mode==='reset'?'Send reset email':'Sign in'}</button>
    </form>{mode==='login'&&<button className="button outline" disabled={busy} onClick={()=>authenticate(()=>signInWithPopup(platform.auth!,new GoogleAuthProvider()))}>Continue with Google</button>}
    <div className="actions">{mode!=='login'?<button className="text-link" onClick={()=>setMode('login')}>Back to sign in</button>:<>{!admin&&<button className="text-link" onClick={()=>setMode('register')}>Create account</button>}<button className="text-link" onClick={()=>setMode('reset')}>Forgot password?</button></>}</div></>:<p>Firebase configuration is incomplete.</p>}
    {notice&&<p role="status">{notice}</p>}{admin&&<Link className="text-link" href="/login">Customer sign in</Link>}
  </div></div>;
}
