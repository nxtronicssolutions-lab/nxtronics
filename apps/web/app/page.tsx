import Link from 'next/link';
import {ArrowRight,ArrowUpRight,Boxes,Cpu,GraduationCap,Layers3,Wrench,Zap,Smartphone} from 'lucide-react';
import {Featured,HomeDescription} from './store';
const services=[
  {title:'3D Printing',description:'Upload a model, choose a material and request a quote.',href:'/printing',icon:Layers3},
  {title:'Internships & Training',description:'Build practical skills through guided projects and programmes.',href:'/internships',icon:GraduationCap},
  {title:'Project Development',description:'Work with us on prototypes, PCBs, robotics and software.',href:'/projects',icon:Wrench},
];
export default function Home(){
  return <>
    <section className="hero"><div className="wrap hero-content">
      <span className="eyebrow"><span className="dot"/> THE ENGINEERING WORKBENCH</span>
      <h1>From Ideas to<br/><em>Innovation.</em></h1>
      <HomeDescription/>
      <div className="actions"><Link className="button primary" href="/submit-project">Submit Your Project <ArrowRight size={18}/></Link><Link className="button outline" href="/store">Explore Marketplace <ArrowUpRight size={17}/></Link></div>
    </div></section>
    <section className="feature-strip"><div className="wrap feature-inner">
      <Link href="/store"><Cpu/> Electronics & Components</Link><Link href="/printing"><Boxes/> Custom 3D Printing</Link><Link href="/internships"><GraduationCap/> Hands-on Training</Link><Link href="/projects"><Zap/> Prototype Development</Link>
    </div></section>
    <section className="wrap section"><div className="section-header"><div><span className="eyebrow">HARDWARE MARKETPLACE</span><h2>Featured hardware</h2></div><Link className="text-link" href="/store">Browse all products <ArrowRight size={17}/></Link></div><Featured/></section>
    <section className="wrap section services"><div className="section-header"><div><span className="eyebrow">ENGINEERING SERVICES</span><h2>Ways to build with us</h2></div></div>
      <div className="grid3">{services.map(({title,description,href,icon:Icon})=><Link className="card service-card" href={href} key={title}><Icon size={24}/><h3>{title}</h3><p>{description}</p><span className="text-link">Explore service <ArrowUpRight size={16}/></span></Link>)}</div>
    </section>
    <section className="wrap section"><div className="app-banner"><div><span className="eyebrow">NXTRONICS FOR ANDROID</span><h2>Your workbench, on the go.</h2><p>Browse components and track your requests from your phone.</p></div><Link className="button primary" href="/download"><Smartphone size={17}/> Download Android App</Link></div></section>
  </>;
}
