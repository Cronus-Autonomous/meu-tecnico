import {base,services,guides} from '../lib/content';
export const dynamic='force-static';
export default function sitemap(){return [{url:base+'/'},{url:base+'/privacidade/'},{url:base+'/londrina/'},{url:base+'/condominios/'},...services.map(s=>({url:base+'/londrina/'+s.slug+'/'})),...guides.map(g=>({url:base+'/guias/'+g.slug+'/'}))]}
