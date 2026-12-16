"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { navigation, type Language } from "@/lib/project";
import { Logo } from "./ui";

function LanguageSwitch({ language, setLanguage }: { language: Language; setLanguage: (language: Language) => void }) {
  const mn = language === "mn";
  return <div className="language-switch" aria-label={mn ? "Хэл сонгох" : "Select language"}>
    <button type="button" aria-pressed={mn} onClick={() => setLanguage("mn")}>MN</button><span aria-hidden="true">/</span><button type="button" aria-pressed={!mn} onClick={() => setLanguage("en")}>EN</button>
  </div>;
}

export function Navigation({ language, setLanguage }: { language: Language; setLanguage: (language: Language) => void }) {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("home");
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const progress = useRef<HTMLDivElement>(null);
  const mn = language === "mn";

  useEffect(() => {
    let ticking = false;
    const update = () => {
      setScrolled(window.scrollY > 40);
      const total = document.documentElement.scrollHeight - window.innerHeight;
      if (progress.current) progress.current.style.transform = `scaleX(${total > 0 ? window.scrollY / total : 0})`;
      ticking = false;
    };
    const onScroll = () => { if (!ticking) { window.requestAnimationFrame(update); ticking = true; } };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) setActive(entry.target.id); });
    }, { rootMargin: "-20% 0px -65% 0px" });
    navigation.forEach(({ id }) => { const element = document.getElementById(id); if (element) observer.observe(element); });
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); observer.disconnect(); };
  }, []);

  useEffect(() => {
    const element = dialog.current;
    if (!element || !open) return;
    element.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnDesktop = () => { if (window.innerWidth >= 1200) setOpen(false); };
    window.addEventListener("resize", closeOnDesktop);
    return () => { element.close(); document.body.style.overflow = previous; window.removeEventListener("resize", closeOnDesktop); };
  }, [open]);

  return <>
    <div className="scroll-progress" ref={progress} aria-hidden="true" />
    <header className={`site-header ${scrolled ? "is-scrolled" : ""}`}>
      <div className="header-inner">
        <Logo />
        <nav className="desktop-nav" aria-label={mn ? "Үндсэн цэс" : "Main navigation"}>{navigation.map((item) => <a key={item.id} href={`#${item.id}`} className={active === item.id ? "active" : ""} aria-current={active === item.id ? "location" : undefined}>{item[language]}</a>)}</nav>
        <div className="header-actions"><LanguageSwitch language={language} setLanguage={setLanguage} /><button type="button" className="menu-toggle icon-button" aria-label={mn ? "Цэс нээх" : "Open menu"} aria-controls="mobile-menu" aria-expanded={open} onClick={() => setOpen(true)}><Menu size={25} /></button></div>
      </div>
    </header>
    <dialog ref={dialog} id="mobile-menu" className="mobile-menu" aria-label={mn ? "Үндсэн цэс" : "Main navigation"} onCancel={() => setOpen(false)}>
      <div className="mobile-menu-top"><div onClick={() => setOpen(false)}><Logo /></div><button type="button" className="icon-button" onClick={() => setOpen(false)} aria-label={mn ? "Цэс хаах" : "Close menu"} autoFocus><X size={26} /></button></div>
      <nav aria-label={mn ? "Гар утасны цэс" : "Mobile navigation"}>{navigation.map((item, index) => <a key={item.id} href={`#${item.id}`} onClick={() => setOpen(false)}><span>0{index + 1}</span>{item[language]}<ArrowUpRight size={20} /></a>)}</nav>
      <div className="mobile-menu-bottom"><LanguageSwitch language={language} setLanguage={setLanguage} /><a href="tel:+97699109264">+976 9910-9264</a></div>
    </dialog>
  </>;
}
