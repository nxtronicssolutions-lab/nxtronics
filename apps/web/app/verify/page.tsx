import {Verify} from '../certificate';
export default async function Page({searchParams}:{searchParams:Promise<{code?:string}>}){return <Verify code={(await searchParams).code}/>;}
