import {Suspense} from 'react';
import {Account} from '../account';
export default function Page(){return <Suspense fallback={<div className="wrap page">Loading your dashboard…</div>}><Account/></Suspense>;}
