import {Verify} from '../../certificate';
export default async function Page({params}:{params:Promise<{id:string}>}){return <Verify code={(await params).id} printable/>;}
