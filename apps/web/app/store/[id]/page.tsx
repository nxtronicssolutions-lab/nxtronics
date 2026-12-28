import {ProductDetail} from '../../store';
export default async function Page({params}:{params:Promise<{id:string}>}) {
  return <ProductDetail id={(await params).id}/>;
}
