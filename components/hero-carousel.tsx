"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, MessageCircle, ClipboardList, Wrench, CalendarCheck, Pause, Play } from "lucide-react";

const cloud = "https://res.cloudinary.com/xiupvhfs/image/upload/f_webp,q_auto,w_1000,c_limit/";
const technician = cloud + "v1798640933/b491b13c-3962-4db0-a9d8-c38b3c41ab0a-ofbpnvd_1.png";
const scenes = [
  { image: "v1798640860/bc12fa0dcdd78ca715d7c2b7cb9cb445.jpg", position: "center 38%", icon: ShieldCheck, title: "Transparência em cada etapa", description: "Registro opcional e pós-venda" },
  { image: "v1798640860/2cd68539c76d63403d47a4f78a8a6429.jpg", position: "center 48%", icon: MessageCircle, title: "Sempre no seu WhatsApp", description: "Peça serviços por texto, áudio ou foto" },
  { image: "v1798640860/b4e53d544ff417f019505ff9c9ff14cd.jpg", position: "center 37%", icon: ClipboardList, title: "Orçamento sem surpresas", description: "Combine o valor antes de executar" },
  { image: "v1798640859/6998b1ada3201df94f115f760014981d.jpg", position: "center 45%", icon: Wrench, title: "Vários reparos, uma visita", description: "Organize sua lista em um só pedido" },
  { image: "v1798640859/0a15acc00cb7a371afc756b528ca99e8.jpg", position: "center 42%", icon: CalendarCheck, title: "Agendamento conveniente", description: "Combine o melhor horário para você" },
] as const;

export default function HeroCarousel() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncPreference = () => setPaused(preference.matches);
    syncPreference();
    preference.addEventListener("change", syncPreference);
    return () => preference.removeEventListener("change", syncPreference);
  }, []);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) setActive((current) => (current + 1) % scenes.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [paused]);

  const benefit = scenes[active];
  const BenefitIcon = benefit.icon;

  return (
    <div className="hero-visual">
      <div className="hero-img hero-carousel-stage">
        <div className="hero-carousel-backgrounds" aria-hidden="true">
          {scenes.map((scene, index) => (
            <img
              key={scene.image}
              className={`hero-carousel-bg${index === active ? " is-active" : ""}`}
              src={cloud + scene.image}
              alt=""
              style={{ objectPosition: scene.position }}
              fetchPriority={index === 0 ? "high" : "low"}
              decoding="async"
            />
          ))}
        </div>
        <img
          className="hero-carousel-technician"
          src={technician}
          alt="Imagem ilustrativa do técnico Meu Técnico, com uniforme, câmera corporal e bolsa de ferramentas"
          width={1000}
          height={1000}
          fetchPriority="high"
          decoding="async"
        />
        <button
          type="button"
          className="hero-carousel-control"
          aria-label={paused ? "Retomar carrossel de ambientes" : "Pausar carrossel de ambientes"}
          title={paused ? "Retomar carrossel" : "Pausar carrossel"}
          onClick={() => setPaused((value) => !value)}
        >
          {paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
        </button>
      </div>
      <div className="hero-float hero-carousel-benefit" aria-live="off">
        <div key={active} className="hero-carousel-benefit-content">
          <div className="iconbox"><BenefitIcon size={26} aria-hidden="true" /></div>
          <div>
            <strong>{benefit.title}</strong>
            <small>{benefit.description}</small>
          </div>
        </div>
      </div>
    </div>
  );
}
