import {RequestForm} from '../services';
export default async function Page({searchParams}:{searchParams:Promise<{product?:string}>}){
  const product=(await searchParams).product;
  return <div className="wrap page project-page"><span className="eyebrow">HARDWARE MARKETPLACE</span><h1>Request hardware</h1><p>Tell us which components you need and how many. We’ll confirm availability and pricing directly.</p><RequestForm collection="hardwareRequests" title="Hardware enquiry" requestReference={product} label="Send hardware enquiry"/></div>;
}
