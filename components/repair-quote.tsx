'use client';
import {useState} from 'react';
import {Plus,Minus,Check,MessageCircle,Clock,Camera,Gift,Search,Tag,ClipboardList,ChevronDown} from 'lucide-react';
import {wa} from '../lib/content';
import {track} from './shell';
import {quoteCatalog,quoteCategories,discountTiers,calculateQuote,durationLabel,money,MAX_QUANTITY,type Quantities} from '../lib/quote-catalog';

const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function Quote(){
  const [quantities,setQuantities]=useState<Quantities>({});
  const [category,setCategory]=useState('all');
  const [search,setSearch]=useState('');
  const [area,setArea]=useState('');
  const [note,setNote]=useState('');
  const [details,setDetails]=useState(true);
  const quote=calculateQuote(quantities);
  const visible=quoteCatalog.filter(item=>(category==='all'||category===item.category)&&normalize(item.name).includes(normalize(search.trim())));
  function change(id:string,delta:number){
    const old=quantities[id]||0;
    if(delta>0&&quote.count===0)track('price_calculator_started',{service:id});
    setQuantities(prev=>({...prev,[id]:Math.max(0,Math.min(MAX_QUANTITY,(prev[id]||0)+delta))}));
  }
  function send(){
    if(!quote.count)return;
    const msg=[
      'Olá! Gostaria de confirmar um orçamento para esta lista de reparos:',
      ...quote.lines.map(item=>'• '+item.quantity+' × '+item.name+' — '+money(item.total)),
      'Subtotal estimado de mão de obra: '+money(quote.subtotal),
      'Desconto simulado: '+quote.rate+'% ('+money(quote.discount)+')',
      'Estimativa com desconto: '+money(quote.total),
      'Tempo estimado de execução: '+durationLabel(quote.minutes),
      'Valores, desconto, materiais, deslocamento e disponibilidade sujeitos à confirmação.',
      area?'Bairro/condomínio: '+area:'',
      note?'Detalhes: '+note:'',
    ].filter(Boolean).join('\n');
    track('price_calculator_completed',{services:quote.lines.map(item=>item.id).join(','),item_count:quote.count,value:quote.total,currency:'BRL',discount_percent:quote.rate});
    track('whatsapp_clicked',{source:'calculator'});
    window.open(wa(msg),'_blank','noopener,noreferrer');
  }
  return <div className="repair-builder">
    <div className="repair-select">
      <div className="repair-heading"><div><h3>Selecione os serviços</h3><p>Monte sua lista e ajuste as quantidades.</p></div><span className="repair-count">{quote.count} selecionado{quote.count!==1?'s':''}</span></div>
      <div className="repair-search"><Search size={19} aria-hidden="true"/><input aria-label="Buscar serviços" placeholder="Buscar reparo, instalação..." value={search} onChange={e=>setSearch(e.target.value)}/></div>
      <div className="repair-filters" aria-label="Categorias de serviços">
        <button type="button" aria-pressed={category==='all'} onClick={()=>setCategory('all')}>Todos</button>
        {quoteCategories.map(c=><button type="button" key={c.id} aria-pressed={category===c.id} onClick={()=>setCategory(c.id)}>{c.label}</button>)}
      </div>
      <div className="repair-items">
        {visible.map(item=>{
          const qty=quantities[item.id]||0;
          return <div key={item.id} className={'repair-item'+(qty?' is-selected':'')}>
            <div className="repair-item-info"><strong>{item.name}</strong><small>{money(item.price)} / unidade{item.id==='frames'?' (conjunto)':''}</small></div>
            <div className="repair-stepper">
              {qty>0?<><button type="button" aria-label={'Remover uma unidade: '+item.name} onClick={()=>change(item.id,-1)}><Minus size={16}/></button><span aria-label="Quantidade">{qty}</span></>:null}
              <button type="button" className="repair-add" aria-label={'Adicionar uma unidade: '+item.name} disabled={qty>=MAX_QUANTITY} onClick={()=>change(item.id,1)}><Plus size={18}/></button>
            </div>
          </div>;
        })}
        {!visible.length&&<p className="repair-empty">Nenhum serviço encontrado. Tente outro termo ou categoria.</p>}
      </div>
      <small className="repair-note">Não encontrou o que precisa? Conte no campo de detalhes ao lado ou abaixo.</small>
    </div>
    <div className="repair-summary" data-clarity-mask="true">
      <div className="repair-summary-heading"><h3><ClipboardList size={19}/> Seu pedido</h3><span><Tag size={14}/> Desconto progressivo</span></div>
      <div className="repair-overview" aria-live="polite" aria-atomic="true">
        <div className="repair-value">
          <span>Estimativa com desconto</span>
          <strong>{money(quote.total)}</strong>
          <div className="repair-saving">{quote.discount>0?<><del>{money(quote.subtotal)}</del><span>− {money(quote.discount)}</span></>:<small>Adicione serviços para simular sua economia.</small>}</div>
        </div>
        <div className="repair-ring" role="img" aria-label={quote.next?'Progresso para '+quote.next.rate+'% de desconto: '+Math.round(quote.progress)+'%':'Desconto máximo atingido'}>
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <defs><linearGradient id="repair-ring-gradient" x1="0" y1="1" x2="1" y2="0"><stop offset="0%" stopColor="#19b9be"/><stop offset="55%" stopColor="#3a83dc"/><stop offset="100%" stopColor="#6047d8"/></linearGradient></defs>
            <circle cx="60" cy="60" r="50" fill="none" stroke="#dce8f1" strokeWidth="10"/>
            <circle cx="60" cy="60" r="50" fill="none" stroke="url(#repair-ring-gradient)" strokeWidth="10" strokeLinecap="round" pathLength="100" strokeDasharray={quote.progress+' 100'} transform="rotate(-90 60 60)" opacity={quote.progress?1:0}/>
          </svg>
          <div><strong>{quote.rate}%</strong><small>desconto</small></div>
        </div>
      </div>
      <div className="repair-next">{quote.next?<><strong>Próxima vantagem: {quote.next.rate}%</strong><span>Faltam {money(quote.remaining)} em serviços.</span></>:<><strong><Check size={15}/> Desconto máximo simulado!</strong><span>Você atingiu a faixa de 20%.</span></>}</div>
      <div className="repair-tiers" aria-label="Faixas de desconto sobre a mão de obra">
        {discountTiers.map(t=><div key={t.min} className={quote.subtotal>=t.min?'reached':''}><span>{t.rate}%</span><small>R$ {t.min.toLocaleString('pt-BR')}</small></div>)}
      </div>
      <div className="repair-chips">
        <div><Clock size={18}/><span><strong>{durationLabel(quote.minutes)}</strong><small>Tempo estimado</small></span></div>
        <div><Gift size={18}/><span><strong>{money(quote.discount)}</strong><small>Economia simulada</small></span></div>
        <div><Camera size={18}/><span><strong>Registro opcional</strong><small>Consulte disponibilidade</small></span></div>
      </div>
      <div className="repair-order">
        <button type="button" className="repair-order-toggle" aria-expanded={details} onClick={()=>setDetails(v=>!v)}><strong>Detalhes do pedido ({quote.count})</strong><ChevronDown className={details?'is-open':''} size={18}/></button>
        {details&&<div className="repair-lines">{quote.lines.length?quote.lines.map(item=><div key={item.id}><span>{item.quantity} × {item.name}</span><strong>{money(item.total)}</strong></div>):<small>Nenhum serviço selecionado.</small>}<div className="repair-subtotal"><span>Subtotal de mão de obra</span><strong>{money(quote.subtotal)}</strong></div></div>}
      </div>
      <div className="repair-fields"><label htmlFor="area">Bairro ou condomínio (opcional)</label><input id="area" placeholder="Ex.: Gleba Palhano" value={area} onChange={e=>setArea(e.target.value)}/><label htmlFor="note">Conte mais (opcional)</label><textarea id="note" rows={2} placeholder="Detalhes, materiais ou outros reparos..." value={note} onChange={e=>setNote(e.target.value)}/></div>
      <button type="button" disabled={!quote.count} className="repair-send" onClick={send}><MessageCircle size={20}/> Enviar pedido pelo WhatsApp</button>
      <p className="repair-terms">Simulação de mão de obra e desconto, sujeita à confirmação. Materiais e deslocamento não inclusos. Tempo estimado, não é agendamento.</p>
    </div>
  </div>;
}
