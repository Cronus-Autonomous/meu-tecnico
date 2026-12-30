import type {Metadata} from 'next';
import './globals.css';
import Analytics from '../components/analytics';
import {base} from '../lib/content';
import {Header,Footer} from '../components/shell';
export const metadata:Metadata={metadataBase:new URL(base),title:{default:'Meu Técnico | Marido de aluguel e pequenos reparos em Londrina',template:'%s | Meu Técnico'},description:'Pequenos reparos, instalações, elétrica e hidráulica residencial em Londrina. Solicite orçamento pelo WhatsApp e organize seus reparos em uma visita.',icons:{icon:'/logo.webp'},openGraph:{type:'website',locale:'pt_BR',siteName:'Meu Técnico',images:['/logo.webp']},verification:{google:'1_10h7DqaGnJTrb7Ewyn3XjMDSgKNSLQW-K5AhJwHxY'},robots:{index:true,follow:true}};
export default function Layout({children}:{children:React.ReactNode}){return <html lang="pt-BR"><body><Header/><main>{children}</main><Footer/><Analytics/></body></html>}
