"use client";

import { useEffect, useRef } from "react";
import { ArrowUpRight } from "lucide-react";

export function Logo({ compact = false }: { compact?: boolean }) {
  return <a className={`brand ${compact ? "brand-compact" : ""}`} href="#home" aria-label="BOGD APARTMENT — Нүүр / Home">
    <svg className="brand-symbol" width="40" height="48" viewBox="0 0 42 50" fill="none" aria-hidden="true"><path d="M4 45V12L19 3l12 7v17l9 5v13H24V31l-9-5v19M19 3v23l12-7M31 27l-12 7M31 10l-12 7" stroke="currentColor" strokeWidth="2.2" /></svg>
    <span className="brand-wordmark"><span>BOGD</span><span>APARTMENT</span></span>
  </a>;
}

export function ArrowLink({ children, href, className = "", external = false }: { children: React.ReactNode; href: string; className?: string; external?: boolean }) {
  return <a href={href} className={`arrow-link ${className}`} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{children}<ArrowUpRight size={17} aria-hidden="true" /></a>;
}

export function SectionHeading({ number, eyebrow, title, description, light = false }: { number: string; eyebrow: string; title: React.ReactNode; description?: string; light?: boolean }) {
  return <div className={`section-heading ${light ? "heading-light" : ""}`}>
    <div className="section-label"><span className="section-number">{number}</span><span>{eyebrow}</span></div>
    <h2>{title}</h2>
    {description && <p>{description}</p>}
  </div>;
}

export function Reveal({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    element.classList.add("reveal-ready");
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        element.classList.add("revealed");
        observer.unobserve(element);
      }
    }, { threshold: 0.08 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <div ref={ref} className={`reveal ${className}`} style={{ "--reveal-delay": `${delay}ms` } as React.CSSProperties}>{children}</div>;
}
