'use client';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {useState} from 'react';
import {ArrowRight,Heart,Search,Cpu,ShoppingBag} from 'lucide-react';
import {money,requestSchema,type Entry} from '@nxtronics/shared';
import {platform,useRows,useSession} from './shell';
export function ProductCard({product}:{product:Entry}){
  const {user,profile,update}=useSession();
  const router=useRouter();
  const saved=profile?.wishlist?.includes(product.id)??false;
  const [notice,setNotice]=useState('');
  const [busy,setBusy]=useState(false);
  async function change(wishlist:boolean){
    if(!user){router.push('/login');return;}
    setBusy(true);
    try {
      if(wishlist) await update({wishlist:saved?(profile?.wishlist??[]).filter(id=>id!==product.id):[...(profile?.wishlist??[]),product.id]});
      else {
        const count=(profile?.cart?.[product.id]??0)+1;
        if(count>(product.stock??0)) throw Error('Available stock is already in your cart.');
        await update({cart:{...profile?.cart,[product.id]:count}});
        setNotice('Added to cart');
      }
    }catch(error){setNotice((error as Error).message);}finally{setBusy(false);}
  }
  return <article className="card product">
    <Link href={'/store/'+product.id} className="product-image">{product.image?<img src={product.image} alt=""/>:<Cpu size={72} strokeWidth={1}/>}</Link>
    <button className={'heart icon-button '+(saved?'selected':'')} aria-pressed={saved} aria-label={saved?'Remove from wishlist':'Save to wishlist'} disabled={busy} onClick={()=>change(true)}><Heart size={18} fill={saved?'currentColor':'none'}/></button>
    <div className="product-body"><span className="eyebrow">{product.category}</span><h3><Link href={'/store/'+product.id}>{product.title}</Link></h3>
      <div className="product-row"><strong>{money(product.price??0)}</strong><span className={(product.stock??0)>0?'stock':'out'}>{(product.stock??0)>0?'In stock':'Out of stock'}</span></div>
      <button className="button outline" disabled={busy||!product.stock} onClick={()=>change(false)}><ShoppingBag size={16}/> Add to cart</button>
      {notice&&<p role="status" className="note">{notice}</p>}
    </div>
  </article>;
}
export function Featured(){
  const {rows,loading,error}=useRows('products');
  return <div className="grid3">{loading?<Loading/>:rows.slice(0,3).map(product=><ProductCard key={product.id} product={product}/>)}{error&&<p role="alert">{error}</p>}</div>;
}
export function Loading(){return <>{[1,2,3].map(value=><div key={value} className="skeleton"/>)}</>;}
export function Store(){
  const {rows,error,loading}=useRows('products');
  const {rows:categories}=useRows('categories');
  const {profile}=useSession();
  const [search,setSearch]=useState('');
  const [category,setCategory]=useState('');
  const [sort,setSort]=useState('');
  const [stock,setStock]=useState(false);
  const [wish,setWish]=useState(false);
  const visible=rows.filter(row=>(!category||row.category===category)&&(!stock||Boolean(row.stock))&&(!wish||profile?.wishlist?.includes(row.id))&&[row.title,row.description,row.category].join(' ').toLowerCase().includes(search.toLowerCase()));
  if(sort) visible.sort((a,b)=>sort==='low'?(a.price??0)-(b.price??0):(b.price??0)-(a.price??0));
  return <div className="wrap page"><span className="eyebrow">NXTRONICS HARDWARE</span><h1>Marketplace</h1><p>Browse boards, sensors, robotics kits and more.</p><Link className="button outline" href="/hardware-request">Request specific hardware</Link>
    <div className="filters"><label className="search"><Search size={18}/><input aria-label="Search products" placeholder="Search products..." value={search} onChange={e=>setSearch(e.target.value)}/></label>
      <select aria-label="Category" value={category} onChange={event=>setCategory(event.target.value)}><option value="">All categories</option>{[...new Set([...categories.map(row=>row.title),...rows.map(row=>row.category).filter(Boolean)])].map(label=><option key={label}>{label}</option>)}</select>
      <select aria-label="Sort products" value={sort} onChange={event=>setSort(event.target.value)}><option value="">Featured</option><option value="low">Price low to high</option><option value="high">Price high to low</option></select>
      <label className="check"><input type="checkbox" checked={stock} onChange={e=>setStock(e.target.checked)}/> In stock</label><label className="check"><input type="checkbox" checked={wish} onChange={e=>setWish(e.target.checked)}/> Wishlist</label>
    </div>
    {error&&<p role="alert">{error}</p>}<div className="grid3">{loading?<Loading/>:visible.map(product=><ProductCard key={product.id} product={product}/>)}</div>
    {!loading&&!visible.length&&<p>No products match your filters.</p>}
  </div>;
}
export function ProductDetail({id}:{id:string}){
  const {rows,loading,error}=useRows('products');
  const product=rows.find(row=>row.id===id);
  return <div className="wrap page"><Link className="text-link" href="/store">← Marketplace</Link>{loading?<Loading/>:product?<div className="detail"><ProductCard product={product}/><div><span className="eyebrow">{product.category}</span><h1>{product.title}</h1><p>{product.description}</p><p>{product.stock??0} units available</p><Link className="button primary" href={'/hardware-request?product='+encodeURIComponent(product.id)}>Request hardware</Link></div></div>:<p>{error||'Product unavailable.'}</p>}</div>;
}
export function Cart(){
  const {user,profile,update,loading}=useSession();
  const {rows}=useRows('products');
  const [status,setStatus]=useState('');
  const [busy,setBusy]=useState(false);
  if(loading) return <div className="wrap page"><Loading/></div>;
  if(!user) return <div className="wrap page"><h1>Your cart</h1><Link className="button primary" href="/login">Sign in</Link></div>;
  const cart=profile?.cart??{};
  const lines=Object.entries(cart).filter(([,quantity])=>quantity>0).map(([id,quantity])=>({id,quantity,product:rows.find(row=>row.id===id)}));
  const total=lines.reduce((sum,line)=>sum+(line.product?.price??0)*line.quantity,0);
  async function order(event:React.FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!user||!lines.length||busy)return;
    setBusy(true);setStatus('');
    try{
      if(lines.some(line=>line.quantity>(line.product?.stock??0))) throw Error('Adjust quantities based on current stock.');
      const form=new FormData(event.currentTarget);
      const data=requestSchema.parse({title:'Hardware order request',description:form.get('details')});
      await platform.save('orders',{...data,ownerId:user.uid,status:'Submitted',items:lines.map(({id,quantity})=>({id,quantity}))},user);
      setStatus('Order request submitted.');
      try {await update({cart:{}});} catch {setStatus('Order request submitted. Your cart could not be cleared.');}
    }catch(error){setStatus((error as Error).message);}finally{setBusy(false);}
  }
  return <div className="wrap page"><h1>Your cart</h1>{lines.length?<form onSubmit={order} className="card form-card">
    {lines.map(({id,quantity,product})=><div className="record" key={id}><div><strong>{product?.title??'Unavailable product'}</strong><p>{money(product?.price??0)}</p></div><div className="actions"><button type="button" className="button outline small" aria-label={'Decrease '+id} onClick={()=>update({cart:{...cart,[id]:quantity-1}}).catch(e=>setStatus(e.message))}>−</button>{quantity}<button type="button" className="button outline small" aria-label={'Increase '+id} disabled={quantity>=(product?.stock??0)} onClick={()=>update({cart:{...cart,[id]:quantity+1}}).catch(e=>setStatus(e.message))}>+</button></div></div>)}
    <strong>Estimated total {money(total)}</strong><label>Delivery details<textarea name="details" minLength={5} maxLength={5000} required placeholder="Delivery address and contact details"/></label><button className="button primary" disabled={busy}>Request order <ArrowRight size={17}/></button>
  </form>:<><p>Your cart is empty.</p><Link className="button outline" href="/store">Browse the marketplace</Link></>}{status&&<p role="status">{status}</p>}</div>;
}

export function HomeDescription(){
  const {rows}=useRows('settings');
  return <p>{rows.find(row=>row.id==='home')?.description??'Find the hardware, fabrication and engineering support to build what you have in mind.'}</p>;
}
