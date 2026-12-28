import {guides,base} from '../../../lib/content';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {Whats} from '../../../components/shell';
export function generateStaticParams(){return guides.map(g=>({slug:g.slug}))}
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const g=guides.find(x=>x.slug===slug);return g?{title:g.title,description:g.summary,alternates:{canonical:'/guias/'+slug+'/'}}:{}}
export default async function Guide({params}:{params:Promise<{slug:string}>}){const {slug}=await params;const g=guides.find(x=>x.slug===slug);if(!g)notFound();return <article className="section"><script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify({'@context':'https://schema.org','@type':'Article',headline:g.title,description:g.summary,author:{'@type':'Organization',name:'Meu Técnico'},publisher:{'@type':'Organization',name:'Meu Técnico'},mainEntityOfPage:base+'/guias/'+slug+'/'})}}/><div className="container article"><Link href="/#guias" className="textlink">Voltar aos guias</Link><h1>{g.title}</h1><p className="hero-lead">{g.summary}</p>{g.body.map((p,i)=><p key={i}>{p}</p>)}<div className="aside"><h3>Precisa de ajuda com um reparo?</h3><Whats source={'guia-'+slug}>Solicitar avaliação</Whats></div></div></article>}
