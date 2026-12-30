import Link from "next/link";
import {
  MapPin,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Camera,
  MessageCircle,
  ClipboardList,
  House,
  Building2,
  CalendarCheck,
  Check,
  Wrench,
  Phone,
  BookOpen,
  ChevronRight,
} from "lucide-react";
import { services, guides, base, faqs } from "../lib/content";
import ServiceIcon from "../components/service-icon";
import { Whats } from "../components/shell";
import {
  Quote,
  FAQ,
  ChatDemo,
  VideoPlaceholder,
} from "../components/interactive";
export const metadata = { alternates: { canonical: "/" } };
export default function Home() {
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": base + "/#organization",
        name: "Meu Técnico",
        url: base,
        logo: base + "/logo.webp",
        telephone: "+55 43 99608-4644",
      },
      {
        "@type": "WebSite",
        url: base,
        name: "Meu Técnico",
        publisher: { "@id": base + "/#organization" },
      },
      {
        "@type": "Service",
        name: "Pequenos reparos residenciais",
        areaServed: { "@type": "City", name: "Londrina" },
        provider: { "@id": base + "/#organization" },
        hasOfferCatalog: {
          "@type": "OfferCatalog",
          name: "Serviços",
          itemListElement: services.map((s) => ({
            "@type": "Offer",
            itemOffered: {
              "@type": "Service",
              name: s.name,
              url: base + "/londrina/" + s.slug + "/",
            },
          })),
        },
      },
    ],
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <div className="location">
              <MapPin size={15} /> Atendimento em Londrina e região*
            </div>
            <h1>
              Pequenos reparos.
              <br /> <span>Grandes soluções.</span>
            </h1>
            <p className="hero-lead">
              Seu técnico de confiança, sempre ao alcance de uma mensagem.
              Resolva instalações, consertos e manutenção residencial sem
              complicação.
            </p>
            <div className="hero-buttons">
              <Whats source="hero">Pedir orçamento pelo WhatsApp</Whats>
              <a className="btn outline" href="#servicos">
                Ver serviços
              </a>
            </div>
            <div className="hero-note">
              <CheckCircle2 size={18} /> Envie uma foto ou uma lista de reparos.
            </div>
            <small className="region-note">
              *Consulte a disponibilidade para seu endereço.
            </small>
          </div>
          <div className="hero-visual">
            <img
              className="hero-img"
              src="/hero.webp"
              alt="Imagem ilustrativa de técnico com uniforme azul e bolsa de ferramentas em uma residência"
              width="1250"
              height="938"
              fetchPriority="high"
            />
            <div className="image-tag">Imagem ilustrativa</div>
            <div className="hero-float">
              <div className="iconbox">
                <ShieldCheck size={26} />
              </div>
              <div>
                <strong>Transparência em cada etapa</strong>
                <small>Orçamento, execução e pós-venda</small>
              </div>
            </div>
          </div>
        </div>
      </section>
      <div className="trust-strip">
        <div className="container trustgrid">
          {[
            {
              i: CalendarCheck,
              t: "Agendamento",
              d: "Combine o melhor horário",
            },
            {
              i: ClipboardList,
              t: "Orçamento claro",
              d: "Aprove antes da execução",
            },
            {
              i: MessageCircle,
              t: "Sempre no WhatsApp",
              d: "Um só contato para sua casa",
            },
            {
              i: ShieldCheck,
              t: "Registro opcional",
              d: "Com autorização do cliente",
            },
          ].map(({ i: I, t, d }) => (
            <div key={t}>
              <I />
              <span>
                <strong>{t}</strong>
                <small>{d}</small>
              </span>
            </div>
          ))}
        </div>
      </div>
      <section id="servicos" className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">SERVIÇOS RESIDENCIAIS</span>
              <h2>
                O que você precisa <span>resolver hoje?</span>
              </h2>
              <p>
                Desde os pequenos consertos até as instalações que você vem
                adiando.
              </p>
            </div>
            <a href="#orcamento" className="textlink">
              Monte sua lista de reparos <ChevronRight size={17} />
            </a>
          </div>
          <div className="service-grid">
            {services.map((s) => (
              <Link
                className="service-card"
                key={s.slug}
                href={"/londrina/" + s.slug + "/"}
              >
                <div className="iconbox">
                  <ServiceIcon name={s.icon} />
                </div>
                <h3>{s.name}</h3>
                <p>{s.desc}</p>
                <ul>
                  {s.tasks.map((t) => (
                    <li key={t}>
                      <Check size={15} />
                      {t}
                    </li>
                  ))}
                </ul>
                <span className="card-link">
                  Conhecer serviço <ChevronRight size={16} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="whatsapp-section" id="diferenciais">
        <div className="container split">
          <div className="whatsapp-copy">
            <span className="eyebrow light">SEU CONTATO DE MANUTENÇÃO</span>
            <h2>
              Deu problema?
              <br />É só falar com o <span>Meu Técnico.</span>
            </h2>
            <p>
              Não precisa baixar outro app nem explicar tudo do zero a cada novo
              pedido. Nossa proposta é tornar a manutenção da sua casa tão
              simples quanto uma conversa.
            </p>
            <div className="feature-list">
              <div>
                <MessageCircle />
                <span>
                  <strong>Texto, áudio ou foto</strong>
                  <small>Descreva o problema do seu jeito.</small>
                </span>
              </div>
              <div>
                <House />
                <span>
                  <strong>Histórico do seu imóvel</strong>
                  <small>
                    Uma experiência personalizada a cada atendimento.
                  </small>
                </span>
              </div>
              <div>
                <ClipboardList />
                <span>
                  <strong>Orçamento e acompanhamento</strong>
                  <small>Consulte os próximos passos em uma conversa.</small>
                </span>
              </div>
            </div>
            <Whats className="green" source="assistente">
              Conversar pelo WhatsApp
            </Whats>
            <p className="micro">
              Assistente inteligente e memória: experiência em implantação.
            </p>
          </div>
          <div className="phone-area">
            <ChatDemo />
          </div>
        </div>
      </section>
      <section id="como-funciona" className="section pale">
        <div className="container">
          <div className="centerhead">
            <span className="eyebrow">SEM COMPLICAÇÃO</span>
            <h2>
              Do pedido ao reparo, <span>em três passos.</span>
            </h2>
            <p>Você conversa. Nós organizamos o restante.</p>
          </div>
          <div className="steps">
            {[
              {
                i: Camera,
                t: "Envie seu pedido",
                d: "Conte o que está precisando. Fotos ajudam na avaliação.",
              },
              {
                i: ClipboardList,
                t: "Confirme o orçamento",
                d: "Alinhe valor, materiais e horário com o atendimento.",
              },
              {
                i: Wrench,
                t: "Receba o técnico",
                d: "Acompanhe a execução e confirme o serviço realizado.",
              },
            ].map(({ i: I, t, d }) => (
              <div key={t}>
                <div className="step-icon">
                  <I size={32} />
                </div>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section id="orcamento" className="section">
        <div className="container">
          <div className="centerhead">
            <span className="eyebrow">RESOLVA TUDO DE UMA VEZ</span>
            <h2>
              Monte sua <span>lista de reparos.</span>
            </h2>
            <p>
              Selecione o que precisa e envie um único pedido para avaliação.
            </p>
          </div>
          <Quote />
        </div>
      </section>
      <section className="section proof">
        <div className="container split">
          <VideoPlaceholder />
          <div>
            <span className="eyebrow">TRANSPARÊNCIA</span>
            <h2>
              Confiança que você <span>pode acompanhar.</span>
            </h2>
            <p>
              O projeto Meu Técnico prevê uma nova experiência: registro do
              atendimento com câmera corporal quando autorizado, fotos de
              conclusão e histórico do serviço.
            </p>
            <div className="checks">
              <p>
                <CheckCircle2 /> Registro opcional, com autorização.
              </p>
              <p>
                <CheckCircle2 /> Aprovação de serviços adicionais.
              </p>
              <p>
                <CheckCircle2 /> Resumo e fotos quando disponíveis.
              </p>
            </div>
            <Whats className="outline" source="transparencia">
              Saiba mais pelo WhatsApp
            </Whats>
          </div>
        </div>
      </section>
      <section id="condominios" className="section">
        <div className="container condo">
          <div>
            <span className="eyebrow light">PARA MORADORES E SÍNDICOS</span>
            <h2>
              Seu condomínio merece
              <br />
              uma manutenção mais simples.
            </h2>
            <p>
              Organize pequenos reparos em apartamentos e áreas comuns. Solicite
              uma proposta de atendimento para seu condomínio.
            </p>
            <Whats
              className="white"
              message="Olá! Gostaria de saber mais sobre o atendimento Meu Técnico para condomínios."
              source="condominios"
            >
              Falar sobre meu condomínio
            </Whats>
          </div>
          <div className="condo-art">
            <Building2 size={100} strokeWidth={1.4} />
            <House size={58} strokeWidth={1.6} />
            <div>Residencial • Comercial • Condomínios</div>
          </div>
        </div>
      </section>
      <section id="guias" className="section pale">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">CENTRAL DE CONHECIMENTO</span>
              <h2>
                Cuide melhor da <span>sua casa.</span>
              </h2>
              <p>Informações úteis para decidir e contratar com segurança.</p>
            </div>
          </div>
          <div className="guide-grid">
            {guides.map((g) => (
              <Link
                className="guide-card"
                key={g.slug}
                href={"/guias/" + g.slug + "/"}
              >
                <BookOpen size={25} />
                <h3>{g.title}</h3>
                <p>{g.summary}</p>
                <span className="card-link">
                  Ler guia <ChevronRight size={16} />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container faq-layout">
          <div>
            <span className="eyebrow">DÚVIDAS FREQUENTES</span>
            <h2>
              Antes de chamar,
              <br /> <span>tire suas dúvidas.</span>
            </h2>
            <p>Não encontrou a resposta? Converse com a gente.</p>
            <Whats className="outline" source="faq">
              Fazer uma pergunta
            </Whats>
          </div>
          <FAQ />
        </div>
      </section>
      <section className="section final-section">
        <div className="container final-cta">
          <div>
            <h2>
              Tem algo esperando
              <br />
              para ser resolvido?
            </h2>
            <p>Uma conversa é suficiente para começar.</p>
          </div>
          <Whats className="white" source="final">
            Solicitar orçamento agora
          </Whats>
        </div>
      </section>
    </>
  );
}
