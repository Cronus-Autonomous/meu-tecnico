import {Wrench,Zap,Droplets,Tv,Armchair,Blinds,ShowerHead,Fan,Hammer} from 'lucide-react';
const icons={wrench:Wrench,zap:Zap,droplets:Droplets,tv:Tv,armchair:Armchair,blinds:Blinds,'shower-head':ShowerHead,fan:Fan,hammer:Hammer};
export default function ServiceIcon({name,size=25}:{name:string,size?:number}){const Icon=icons[name as keyof typeof icons]||Wrench;return <Icon size={size}/>}
