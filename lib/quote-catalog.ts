// Referência inicial: orçamento EFP Manutenções, dez/2026, para múltiplos reparos.
// Valores e durações estimados, não constituem tabela definitiva de contratação.
export const quoteCategories = [
  {id:'electric', label:'Elétrica e instalações'},
  {id:'water', label:'Hidráulica'},
  {id:'tv', label:'TV e suportes'},
  {id:'furniture', label:'Móveis e ajustes'},
  {id:'fix', label:'Fixações e acabamentos'},
] as const;
export const quoteCatalog = [
  {id:'socket',category:'electric',name:'Troca de tomada',price:35,minutes:20},
  {id:'switch',category:'electric',name:'Troca de interruptor',price:35,minutes:20},
  {id:'light',category:'electric',name:'Instalação de luminária',price:40,minutes:25},
  {id:'shower',category:'electric',name:'Troca de chuveiro elétrico',price:120,minutes:45},
  {id:'fan',category:'electric',name:'Ventilador de teto com luminária',price:150,minutes:75},
  {id:'tap',category:'water',name:'Troca de torneira',price:70,minutes:30},
  {id:'siphon',category:'water',name:'Troca de sifão',price:40,minutes:25},
  {id:'flush',category:'water',name:'Verificação e ajuste de descarga',price:70,minutes:40},
  {id:'silicone',category:'water',name:'Renovação de silicone da pia',price:70,minutes:40},
  {id:'tv43',category:'tv',name:'Instalação de TV até 43″',price:90,minutes:45},
  {id:'tv55',category:'tv',name:'Instalação de TV até 55″',price:120,minutes:60},
  {id:'dresser',category:'furniture',name:'Montagem de cômoda (4 gavetas)',price:110,minutes:90},
  {id:'cabinet',category:'furniture',name:'Regulagem de porta de armário',price:20,minutes:15},
  {id:'wardrobe',category:'furniture',name:'Ajuste de dobradiças de guarda-roupa',price:50,minutes:30},
  {id:'lock',category:'fix',name:'Ajuste de fechadura',price:50,minutes:30},
  {id:'handle',category:'fix',name:'Troca de maçaneta',price:30,minutes:20},
  {id:'shelf',category:'fix',name:'Instalação de prateleira',price:50,minutes:30},
  {id:'remove-shelf',category:'fix',name:'Retirada de prateleira',price:20,minutes:15},
  {id:'curtain',category:'fix',name:'Instalação de varão de cortina',price:60,minutes:30},
  {id:'blind',category:'fix',name:'Instalação de persiana',price:80,minutes:45},
  {id:'frames',category:'fix',name:'Fixação de 4 quadros e 1 espelho',price:75,minutes:50},
] as const;
// Faixas demonstrativas: desconto único, não cumulativo, sobre a mão de obra.
export const discountTiers = [{min:100,rate:5},{min:300,rate:7},{min:500,rate:10},{min:700,rate:15},{min:1000,rate:20}] as const;
export type Quantities = Record<string,number>;
export const MAX_QUANTITY=20;
export const money=(value:number)=>value.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
export function calculateQuote(quantities:Quantities){
  const lines=quoteCatalog.flatMap(item=>{
    const quantity=Math.min(MAX_QUANTITY,Math.max(0,Math.floor(quantities[item.id]||0)));
    return quantity?[{...item,quantity,total:item.price*quantity}]:[];
  });
  const subtotal=lines.reduce((sum,item)=>sum+item.total,0);
  const count=lines.reduce((sum,item)=>sum+item.quantity,0);
  const minutes=lines.reduce((sum,item)=>sum+item.minutes*item.quantity,0);
  const current=[...discountTiers].reverse().find(tier=>subtotal>=tier.min);
  const next=discountTiers.find(tier=>subtotal<tier.min);
  const rate=current?.rate??0;
  const discount=Math.round(subtotal*rate)/100;
  const total=Math.round((subtotal-discount)*100)/100;
  const progress=next?Math.max(0,Math.min(100, (subtotal-(current?.min??0))/(next.min-(current?.min??0))*100)):100;
  return {lines,subtotal,count,minutes,rate,discount,total,next,progress,remaining:next?next.min-subtotal:0};
}
export function durationLabel(minutes:number){
  if(!minutes)return '—';
  const hours=Math.floor(minutes/60), rest=minutes%60;
  return [hours?hours+'h':'',rest?rest+'min':''].filter(Boolean).join(' ');
}
