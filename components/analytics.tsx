'use client';
import {useEffect,useState} from 'react';
import {usePathname} from 'next/navigation';
const KEY='mt_analytics_consent_v1';
const gtm=process.env.NEXT_PUBLIC_GTM_ID;
const ga=process.env.NEXT_PUBLIC_GA4_ID;
const clarity=process.env.NEXT_PUBLIC_CLARITY_ID;
const valid=(v:string|undefined,re:RegExp)=>v&&re.test(v);
type W=Window & {dataLayer?:unknown[];gtag?:(...args:unknown[])=>void;clarity?:((...args:unknown[])=>void)&{q?:unknown[][]}};
const get=()=>window as W;
function script(id:string,src:string){if(document.getElementById(id))return;const s=document.createElement('script');s.id=id;s.src=src;s.async=true;document.head.appendChild(s);}
function init(){const w=get();w.dataLayer=w.dataLayer||[];w.gtag=w.gtag||function(){w.dataLayer!.push(arguments)};w.gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});w.gtag('consent','update',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
if(valid(gtm,/^GTM-[A-Z0-9]+$/)){w.dataLayer.push({'gtm.start':Date.now(),event:'gtm.js'});script('mt-gtm','https://www.googletagmanager.com/gtm.js?id='+gtm);}else if(valid(ga,/^G-[A-Z0-9]+$/)){w.gtag('js',new Date());w.gtag('config',ga,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false});script('mt-ga','https://www.googletagmanager.com/gtag/js?id='+ga);}
if(valid(clarity,/^[a-zA-Z0-9]+$/)){const c=function(...args:unknown[]){(c.q=c.q||[]).push(args)} as NonNullable<W['clarity']>;w.clarity=w.clarity||c;w.clarity('consentv2',{ad_Storage:'denied',analytics_Storage:'granted'});script('mt-clarity','https://www.clarity.ms/tag/'+clarity);}
}
export function analyticsEvent(event:string,data:Record<string,unknown>={}){if(typeof window==='undefined'||localStorage.getItem(KEY)!=='granted')return;const w=get();const safe:Record<string,unknown>={};for(const k of ['source','service','services','item_count','section'])if(typeof data[k]==='string'||typeof data[k]==='number')safe[k]=data[k];if(valid(gtm,/^GTM-[A-Z0-9]+$/)){(w.dataLayer=w.dataLayer||[]).push({event,...safe});}else if(valid(ga,/^G-[A-Z0-9]+$/)){w.gtag?.('event',event,safe);}}
export default function Analytics(){const pathname=usePathname();const [choice,setChoice]=useState<string|null|undefined>(undefined);const [open,setOpen]=useState(false);
useEffect(()=>{const c=localStorage.getItem(KEY);setChoice(c);if(c==='granted')init();const cb=()=>setOpen(true);window.addEventListener('mt-cookie-settings',cb);return()=>window.removeEventListener('mt-cookie-settings',cb)},[]);
useEffect(()=>{if(choice!=='granted')return;const w=get();const page_location=location.origin+pathname;if(valid(gtm,/^GTM-[A-Z0-9]+$/)){(w.dataLayer=w.dataLayer||[]).push({event:'mt_page_view',page_location,page_path:pathname,page_title:document.title});}else if(valid(ga,/^G-[A-Z0-9]+$/)){w.gtag?.('event','page_view',{page_location,page_path:pathname,page_title:document.title});}if(/^\/londrina\/[^/]+/.test(pathname))analyticsEvent('service_page_view',{service:pathname.split('/')[2]});},[pathname,choice]);
function decide(grant:boolean){localStorage.setItem(KEY,grant?'granted':'denied');setChoice(grant?'granted':'denied');setOpen(false);if(grant){if(!document.getElementById('mt-gtm')&&!document.getElementById('mt-ga')&&!document.getElementById('mt-clarity'))init();}else {get().gtag?.('consent','update',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});get().clarity?.('consentv2',{analytics_Storage:'denied',ad_Storage:'denied'});if(document.getElementById('mt-gtm')||document.getElementById('mt-ga')||document.getElementById('mt-clarity'))location.reload();}}
if(choice===undefined||(!open&&choice!==null))return null;
return <aside className="cookie-panel" role="region" aria-label="Preferências de privacidade"><div><strong>Cookies de análise</strong><p>Usamos análise de visitas para melhorar o site. Você pode aceitar ou recusar; o atendimento pelo WhatsApp funciona normalmente.</p><a href="/privacidade/">Saiba mais</a></div><div className="cookie-buttons"><button className="btn outline" onClick={()=>decide(false)}>Recusar</button><button className="btn" onClick={()=>decide(true)}>Aceitar análise</button></div></aside>}
