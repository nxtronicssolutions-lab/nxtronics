import {Login} from '../auth';
export default async function Page({searchParams}:{searchParams:Promise<{next?:string}>}){
  return <Login destination={(await searchParams).next==='project'?'/submit-project':'/account'}/>;
}
