import {base} from '../lib/content';
export const dynamic='force-static';
export default function robots(){return {rules:[{userAgent:'*',allow:'/'},{userAgent:'OAI-SearchBot',allow:'/'},{userAgent:'PerplexityBot',allow:'/'},{userAgent:'GPTBot',disallow:'/'}],sitemap:base+'/sitemap.xml'}}
