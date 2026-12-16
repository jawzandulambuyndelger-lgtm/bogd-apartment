"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Building2, Bus, Check, ChevronRight, Clock3, ExternalLink, Facebook, GraduationCap, Layers3, Leaf, MapPin, Maximize2, Mountain, Phone, PlugZap, Ruler, ShieldCheck } from "lucide-react";
import { apartments, destinations, facebook, mapQuery, mapUrl, navigation, phones, projectImages, type GalleryImage, type Language } from "@/lib/project";
import { BuildingViewer } from "./exterior/building-viewer";
import { FloorInformationPanel } from "./exterior/floor-information-panel";
import { useFloorExplorer } from "./exterior/use-floor-explorer";
import { Lightbox, type LightboxSelection } from "./lightbox";
import { Navigation } from "./navigation";
import { ArrowLink, Logo, Reveal, SectionHeading } from "./ui";

type SectionProps = { language: Language };
type ImageSectionProps = SectionProps & { openLightbox: (images: GalleryImage[], index: number) => void };

function Hero({ language }: SectionProps) {
  const mn = language === "mn";
  const hero = useRef<HTMLElement>(null);
  const media = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let ticking = false;
    const update = () => {
      if (media.current && hero.current && window.scrollY < hero.current.offsetHeight) media.current.style.setProperty("--parallax", `${Math.min(window.scrollY * 0.13, 90)}px`);
      ticking = false;
    };
    const scroll = () => { if (!ticking) { window.requestAnimationFrame(update); ticking = true; } };
    window.addEventListener("scroll", scroll, { passive: true });
    return () => window.removeEventListener("scroll", scroll);
  }, []);

  return <section id="home" className="hero" ref={hero} aria-labelledby="hero-title">
    <div className="hero-media" ref={media}><Image src={projectImages.building} alt={mn ? "Зайсан дахь BOGD APARTMENT төслийн архитектурын дүрслэл" : "Architectural rendering of BOGD APARTMENT in Zaisan"} fill priority sizes="100vw" quality={90} className="hero-image" /></div>
    <div className="hero-overlay" />
    <div className="hero-content container">
      <div className="hero-eyebrow"><span className="gold-line" /><span>{mn ? "ЗАЙСАН · УЛААНБААТАР" : "ZAISAN · ULAANBAATAR"}</span></div>
      <h1 id="hero-title"><span>BOGD</span><span>APARTMENT<span className="title-dot">.</span></span></h1>
      <p className="hero-subtitle">{mn ? <>Таны хотын<br />шинэ амьдрал.</> : <>A new perspective<br />on city living.</>}</p>
      
      <div className="hero-buttons"><a className="button button-gold" href="#apartments">{mn ? "Орон сууц үзэх" : "Explore residences"}<ArrowUpRight size={18} /></a></div>
    </div>
    <div className="hero-side-note" aria-hidden="true">ARCHITECTURE. NATURE. LIFE.</div>
    <div className="hero-bottom container"><div className="hero-stats"><div><strong>16</strong><span>{mn ? "ДАВХАР" : "FLOORS"}</span></div><div><strong>02</strong><span>{mn ? "БЛОК" : "BLOCKS"}</span></div><div><strong>210</strong><span>{mn ? "АЙЛЫН ОРОН СУУЦ" : "RESIDENCES"}</span></div><div className="handover-stat"><strong>2027</strong><span>{mn ? "II УЛИРАЛД АШИГЛАЛТАД ОРОХ ТӨЛӨВЛӨГӨӨТЭЙ" : "PLANNED HANDOVER"}</span></div></div><a className="scroll-hint" href="#about" aria-label={mn ? "Төслийн тухай хэсэг рүү" : "Scroll to the project"}><span>{mn ? "ДООШ ГҮЙЛГЭХ" : "SCROLL TO DISCOVER"}</span><span className="scroll-circle"><ArrowDown size={20} /></span></a></div>
    <span className="hero-render-label">{mn ? "Төслийн архитектурын дүрслэл" : "Architectural project rendering"}</span>
  </section>;
}

function About({ language, openLightbox }: ImageSectionProps) {
  const explorer = useFloorExplorer();
  const mn = language === "mn";
  return <section id="about" className="about-section section-ivory section-space">
    <div className="container">
      <div className="about-heading-row"><Reveal><SectionHeading number="01" eyebrow={mn ? "ТӨСЛИЙН ТУХАЙ" : "THE PROJECT"} title={mn ? <>Хотын хэмнэл.<br /><em>Байгалийн амар амгалан.</em></> : <>The rhythm of the city.<br /><em>The calm of nature.</em></>} /></Reveal></div>
      <div className="about-grid"><Reveal className="about-visual"><BuildingViewer language={language} explorer={explorer} onOpenOriginal={() => openLightbox([{ image: projectImages.building, original: "/images/bogd/01-bogd-building-render.webp", title: mn ? "BOGD APARTMENT — Архитектурын дүрслэл" : "BOGD APARTMENT — Architectural rendering" }], 0)} /><div className="image-caption"><span>BOGD APARTMENT</span><span>{mn ? "ЗАЙСАН, УЛААНБААТАР" : "ZAISAN, ULAANBAATAR"}</span></div></Reveal>
        <Reveal className={`about-copy ${explorer.selection ? "has-floor-selection" : ""}`} delay={100}>{explorer.selection ? <FloorInformationPanel selection={explorer.selection} language={language} onClose={explorer.reset} onPlan={(plan, choices) => openLightbox(choices.map((apartment) => ({ image: apartment.image, original: apartment.original, title: `${apartment.area} м² · ${apartment.rooms} ${mn ? "өрөө орон сууц" : "room apartment"}`, apartment })), choices.findIndex((choice) => choice.id === plan.id))} /> : <><span className="eyebrow">{mn ? "ТАНЫ ШИНЭ ГЭРИЙН ЭХЛЭЛ" : "THE BEGINNING OF YOUR NEXT CHAPTER"}</span><h3>{mn ? <>Зөв байршил.<br />Зөв сонголт.</> : <>A considered location.<br />An inspired choice.</>}</h3><p>{mn ? "BOGD APARTMENT нь Улаанбаатар хотын Хан-Уул дүүргийн 11-р хороо, Зайсангийн бүсэд байрлах, орчин үеийн архитектур болон тав тухтай амьдрах орчныг хослуулсан орон сууцны төсөл юм." : "BOGD APARTMENT is a residential development in the Zaisan area of Khan-Uul District’s 11th khoroo, Ulaanbaatar, bringing together contemporary architecture and a comfortable living environment."}</p><p>{mn ? "Бүрэн цутгамал хийцлэлтэй, 16 давхар, 2 блок бүхий нийт 210 айлын орон сууц." : "A fully cast-in-place structure with 16 floors, two blocks, and a total of 210 residences."}</p><div className="about-specs"><div><Layers3 size={22} strokeWidth={1.3} /><span>{mn ? "Бүрэн цутгамал" : "Cast-in-place"}<small>{mn ? "ХИЙЦЛЭЛ" : "CONSTRUCTION"}</small></span></div><div><Ruler size={22} strokeWidth={1.3} /><span>40.80–81.28 м²<small>{mn ? "ТАЛБАЙН СОНГОЛТ" : "RESIDENCE SIZES"}</small></span></div></div><ArrowLink href="#apartments">{mn ? "Өөрийн орон зайг нээх" : "Discover your space"}</ArrowLink></>}</Reveal>
      </div>
      <Reveal><div className="architectural-note"><span>THOUGHTFULLY DESIGNED.</span><span className="architectural-note-line" /><span>{mn ? "АМЬДРАЛЫН ХЭВ МАЯГТ ТАНЬ НИЙЦСЭН." : "BEAUTIFULLY LIVED."}</span></div></Reveal>
    </div>
  </section>;
}

function Features({ language }: SectionProps) {
  const mn = language === "mn";
  const features = [
    { icon: ShieldCheck, mn: "Бүрэн цутгамал хийцлэл", en: "Fully cast-in-place structure", detailMn: "Бүтээцийн чанарыг эрхэмлэсэн архитектур.", detailEn: "Architecture built around structural quality." },
    { icon: Building2, mn: "16 давхар архитектур", en: "16 floors of contemporary architecture", detailMn: "Хотын орчин үеийн төрхийг илэрхийлэх шийдэл.", detailEn: "A considered expression of contemporary city living." },
    { icon: Layers3, mn: "2 блок, 210 айл", en: "Two blocks. 210 residences.", detailMn: "Таны амьдралын шинэ хаяг.", detailEn: "A new address for the next chapter of your life." },
    { icon: PlugZap, mn: "Төвийн инженерийн шугам сүлжээ", en: "Central utility connections", detailMn: "Төвийн инженерийн дэд бүтцэд холбогдоно.", detailEn: "Connected to the central engineering infrastructure." },
    { icon: Leaf, mn: "Зайсангийн байгалийн орчин", en: "The natural setting of Zaisan", detailMn: "Цэвэр агаар, байгальд ойр амьдралын хэв маяг.", detailEn: "Fresh air and a way of living closer to nature." },
    { icon: GraduationCap, mn: "Өдөр тутмын хэрэгцээнд ойр", en: "Close to everyday essentials", detailMn: "Сургууль, цэцэрлэг, үйлчилгээний байгууллагууд.", detailEn: "Schools, kindergartens, and local services nearby." },
  ];
  return <section className="features-section section-space" aria-labelledby="features-title"><div className="container"><Reveal><div className="features-heading"><span className="eyebrow">{mn ? "АМЬДРАЛЫГ ТӨГӨЛДӨР БОЛГОХ ДЭЛГЭРЭНГҮЙ" : "THE DETAILS THAT MAKE A DIFFERENCE"}</span><h2 id="features-title">{mn ? "Тав тухыг бүтээх 6 давуу тал." : "Six reasons to feel at home."}</h2><p>{mn ? "Архитектураас байршил хүртэл — таны өдөр бүрийн төлөө." : "From the architecture to the address — considered for your everyday life."}</p></div></Reveal><div className="features-grid">{features.map((feature, index) => <Reveal key={feature.en} delay={(index % 3) * 70}><div className="feature"><div className="feature-top"><feature.icon size={32} strokeWidth={1.15} aria-hidden="true" /><span>0{index + 1}</span></div><h3>{mn ? feature.mn : feature.en}</h3><p>{mn ? feature.detailMn : feature.detailEn}</p></div></Reveal>)}</div></div></section>;
}

function ApartmentSelection({ language, openLightbox }: ImageSectionProps) {
  const mn = language === "mn";
  const [filter, setFilter] = useState<0 | 2 | 3>(0);
  const filtered = apartments.filter((apartment) => !filter || apartment.rooms === filter);
  const images: GalleryImage[] = filtered.map((apartment) => ({ image: apartment.image, original: apartment.original, title: `${apartment.area} м² · ${apartment.rooms} ${mn ? "өрөө орон сууц" : "room apartment"}`, apartment }));

  return <section id="apartments" className="apartments-section section-ivory section-space"><div className="container"><Reveal><div className="apartments-heading-row"><SectionHeading number="02" eyebrow={mn ? "ПЛАН ЗУРАГ" : "FLOOR PLANS"} title={mn ? <>Таны амьдралд тохирох<br /><em>өөрийн орон зай.</em></> : <>A space to make<br /><em>your own.</em></>} /><div className="apartment-range"><span>40.80 — 81.28 <small>м²</small></span><p>{mn ? "2, 3 өрөөний 7 төрлийн төлөвлөлт" : "Seven considered layouts. Two or three rooms."}</p></div></div></Reveal>
      <div className="apartment-controls" id="floorplans"><div className="apartment-filters" role="group" aria-label={mn ? "Өрөөний тоогоор шүүх" : "Filter by number of rooms"}>{([0, 2, 3] as const).map((value) => <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)} className={filter === value ? "selected" : ""}>{value === 0 ? (mn ? "Бүгд" : "All residences") : `${value} ${mn ? "өрөө" : "rooms"}`}<span>{value === 0 ? "07" : value === 2 ? "05" : "02"}</span></button>)}</div><span className="filter-result" role="status" aria-live="polite">{String(filtered.length).padStart(2, "0")} {mn ? "СОНГОЛТ" : "RESIDENCES"}</span></div>
      <div className="apartment-grid">{filtered.map((apartment, index) => <article className="apartment-card" key={apartment.id} data-area={apartment.area} data-rooms={apartment.rooms}><button type="button" className="apartment-image-button" onClick={() => openLightbox(images, index)} aria-label={mn ? `${apartment.area} м², ${apartment.rooms} өрөөний план зураг томруулж үзэх` : `View ${apartment.area} m², ${apartment.rooms} room floor plan`}><Image src={apartment.image} alt={`${apartment.area} м² · ${apartment.rooms} ${mn ? "өрөө — эх план зураг" : "rooms — original floor plan"}`} sizes="(max-width: 600px) 100vw, (max-width: 1000px) 50vw, 33vw" className="apartment-image" /><span className="apartment-room-badge">{apartment.rooms} {mn ? "ӨРӨӨ" : "ROOMS"}</span><span className="apartment-zoom"><Maximize2 size={18} /></span></button><div className="apartment-card-info"><div><span className="apartment-type-label">{mn ? "НИЙТ ТАЛБАЙ" : "TOTAL AREA"}</span><h3>{apartment.area}<span> м²</span></h3></div><button type="button" className="apartment-detail-button" onClick={() => openLightbox(images, index)} aria-label={mn ? `${apartment.area} м² орон сууцны дэлгэрэнгүй` : `${apartment.area} m² apartment details`}><ArrowUpRight size={22} strokeWidth={1.5} /></button></div><div className="apartment-card-footer"><span>{apartment.rooms} {mn ? "өрөө орон сууц" : "room apartment"}</span><button type="button" onClick={() => openLightbox(images, index)}>{mn ? "Дэлгэрэнгүй" : "View details"}<ChevronRight size={13} /></button></div></article>)}</div>
      <Reveal><div className="apartments-help"><p>{mn ? "Танд тохирох төлөвлөлтийг хамтдаа сонгоё." : "Let us help you find a layout that feels like home."}</p><ArrowLink href="#contact">{mn ? "Борлуулалтын зөвлөхтэй холбогдох" : "Speak to a sales advisor"}</ArrowLink></div></Reveal>
    </div></section>;
}

function Location({ language }: SectionProps) {
  const mn = language === "mn";
  const icons = { landmark: Building2, nature: Leaf, school: GraduationCap, transport: Bus };
  return <section id="location" className="location-section section-space"><div className="container"><Reveal><div className="location-heading-row"><SectionHeading number="03" eyebrow={mn ? "БАЙРШИЛ" : "THE NEIGHBOURHOOD"} light title={mn ? <>Зайсангийн<br /><em>тав тух.</em></> : <>The quiet appeal<br /><em>of Zaisan.</em></>} /><div className="location-intro"><MapPin size={22} strokeWidth={1.25} /><div><p>{mn ? "Хан-Уул дүүрэг, 11-р хороо, Зайсан." : "Zaisan, 11th khoroo, Khan-Uul District."}</p><span>{mn ? "ХААИС-ийн урд талд, Golden Buddha-гийн баруун талд." : "South of the Mongolian University of Life Sciences, west of Golden Buddha."}</span></div></div></div></Reveal>
      <div className="location-grid"><Reveal className="map-wrap"><div className="location-map"><iframe src={`https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`} title={mn ? "Зайсан, ХААИС орчмын Google газрын зураг" : "Google map of the Zaisan area near the Mongolian University of Life Sciences"} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen /><div className="map-overlay-label"><MapPin size={18} /><div><strong>{mn ? "ЗАЙСАН" : "ZAISAN"}</strong><span>{mn ? "ХААИС орчмын байршлын хайлт" : "Area search near the university"}</span></div></div></div><a className="map-link" href={mapUrl} target="_blank" rel="noopener noreferrer"><span>{mn ? "GOOGLE MAPS ДЭЭР ХАЙХ" : "SEARCH ON GOOGLE MAPS"}</span><ExternalLink size={16} /></a></Reveal>
        <Reveal className="nearby-list" delay={80}><span className="eyebrow">{mn ? "АМЬДРАЛ ТАНЬ ОЙРХОН" : "CLOSE TO WHAT MATTERS"}</span>{destinations.map((destination) => { const Icon = icons[destination.type]; return <div className="nearby-item" key={destination.en}><Icon size={20} strokeWidth={1.2} aria-hidden="true" /><span>{destination[language]}</span><strong>{destination.time}<small>{mn ? "мин" : "min"}</small></strong></div>; })}</Reveal></div>
      <Reveal><div className="location-quote"><Mountain size={35} strokeWidth={1} /><p>{mn ? <>Хотын амьдралд ойр.<br className="mobile-only" /> <em>Байгалийн тайван хэмнэлд.</em></> : <>Connected to the city. <em>Closer to nature.</em></>}</p></div></Reveal>
    </div></section>;
}

function Payment({ language }: SectionProps) {
  const mn = language === "mn";
  const conditions = [
    { number: "01", percent: "30", titleMn: "Хүүгүй хувь лизинг", titleEn: "Interest-free instalments", tagMn: "УЯН ХАТАН ТӨЛӨЛТ", tagEn: "FLEXIBLE PAYMENTS", bodyMn: "Үлдэгдэл төлбөрийг ашиглалтад орох хүртэл 10 сарын хугацаанд хүүгүй төлөх нөхцөл.", bodyEn: "Pay the remaining balance interest-free over ten months before handover.", footMn: "10 сарын хугацаанд · Хүүгүй", footEn: "10 months · Interest-free" },
    { number: "02", percent: "30", titleMn: "Бартер", titleEn: "Property & vehicle exchange", tagMn: "ХӨРӨНГӨӨ ОРОЛЦУУЛАХ", tagEn: "PUT YOUR ASSETS TOWARDS HOME", bodyMn: "Үлдэгдэл төлбөрт орон сууц болон автомашин оролцуулах боломж.", bodyEn: "An apartment or vehicle may be considered towards the remaining balance.", footMn: "Орон сууц · Автомашин", footEn: "Apartment · Vehicle" },
    { number: "03", percent: "40", titleMn: "Банкны зээл", titleEn: "Bank financing", tagMn: "БАНКНЫ САНХҮҮЖИЛТ", tagEn: "BANK FINANCING", bodyMn: "Ашиглалтад орсны дараа сонгосон банкны зээлээр шийдвэрлэх нөхцөл.", bodyEn: "Finance the balance through your chosen bank after the development is commissioned.", footMn: "Ашиглалтад орсны дараа", footEn: "After commissioning" },
  ];
  return <section id="payment" className="payment-section section-ivory section-space"><div className="container"><Reveal><div className="payment-heading-row"><SectionHeading number="04" eyebrow={mn ? "ТӨЛБӨРИЙН НӨХЦӨЛ" : "PAYMENT OPTIONS"} title={mn ? <>Шинэ гэрт хүрэх<br /><em>таны боломж.</em></> : <>Your way<br /><em>to a new home.</em></>} /><p className="section-side-copy">{mn ? "Өөрийн санхүүгийн төлөвлөгөөнд тохирох төлбөрийн нөхцөлийг сонгоорой." : "Explore payment options to suit your financial plans."}</p></div></Reveal><div className="payment-grid">{conditions.map((condition, index) => <Reveal key={condition.number} delay={index * 80}><article className={`payment-card ${index === 0 ? "payment-featured" : ""}`}><div className="payment-card-top"><span>{mn ? condition.tagMn : condition.tagEn}</span><span>{condition.number}</span></div><h3>{mn ? condition.titleMn : condition.titleEn}</h3><div className="payment-percent">{condition.percent}<span>%</span></div><span className="payment-down-label">{mn ? "УРЬДЧИЛГАА ТӨЛБӨР" : "DOWN PAYMENT"}</span><p>{mn ? condition.bodyMn : condition.bodyEn}</p><div className="payment-foot"><Check size={15} strokeWidth={1.5} /><span>{mn ? condition.footMn : condition.footEn}</span></div><ArrowLink href="#contact">{mn ? "Нөхцөл лавлах" : "Discuss this option"}</ArrowLink></article></Reveal>)}</div></div></section>;
}

function Contact({ language }: SectionProps) {
  const mn = language === "mn";
  return <section id="contact" className="contact-section section-space"><div className="container"><Reveal><div className="contact-heading-row"><SectionHeading number="07" eyebrow={mn ? "ХОЛБОО БАРИХ" : "LET’S TALK"} light title={mn ? <>Таны шинэ гэр<br /><em>таныг хүлээж байна.</em></> : <>Your new home<br /><em>is waiting for you.</em></>} /><ArrowUpRight className="contact-heading-arrow" size={80} strokeWidth={0.6} aria-hidden="true" /></div></Reveal><div className="contact-grid"><Reveal className="contact-details"><div className="contact-block"><span className="eyebrow">{mn ? "БОРЛУУЛАЛТЫН АЛБА" : "SPEAK TO OUR SALES TEAM"}</span><div className="phone-list">{phones.map((phone) => <a key={phone} href={`tel:+976${phone.replace("-", "")}`}><span>{phone}</span><Phone size={20} strokeWidth={1.25} /></a>)}</div></div><div className="contact-office"><MapPin size={21} strokeWidth={1.2} /><div><h3>{mn ? "Борлуулалтын оффис" : "Sales office"}</h3><p>{mn ? <>Баянзүрх дүүрэг, 26-р хороо,<br />Олимп плаза, 203 тоот.</> : <>Olymp Plaza, Office 203,<br />26th khoroo, Bayanzurkh District.</>}</p></div></div><div className="contact-office"><Clock3 size={21} strokeWidth={1.2} /><div><h3>{mn ? "Ажиллах цаг" : "Opening hours"}</h3><p>{mn ? "Даваа–Бямба: 08:00–17:00" : "Monday–Saturday: 08:00–17:00"}</p></div></div><a className="contact-facebook" href={facebook} target="_blank" rel="noopener noreferrer"><Facebook size={19} strokeWidth={1.5} /><span>BOGD APARTMENT</span><ArrowUpRight size={18} /></a></Reveal></div></div></section>;
}

function Footer({ language }: SectionProps) {
  const mn = language === "mn";
  return <footer className="site-footer"><div className="container"><div className="footer-main"><div className="footer-brand"><Logo /></div><div className="footer-nav"><span className="eyebrow">{mn ? "ТӨСЛИЙГ НЭЭХ" : "EXPLORE THE PROJECT"}</span><nav aria-label={mn ? "Хөл хэсгийн цэс" : "Footer navigation"}>{navigation.filter((item) => item.id !== "home").map((item) => <a href={`#${item.id}`} key={item.id}>{item[language]}</a>)}</nav></div><div className="footer-contact"><span className="eyebrow">{mn ? "ХОЛБОО БАРИХ" : "GET IN TOUCH"}</span><a href="tel:+97699109264">+976 9910-9264</a><a href="tel:+97699057949">+976 9905-7949</a><a href="tel:+97680034422">+976 8003-4422</a><a className="footer-social" href={facebook} target="_blank" rel="noopener noreferrer">Facebook<ArrowUpRight size={14} /></a></div></div><div className="footer-bottom"><p>© {new Date().getFullYear()} BOGD APARTMENT. {mn ? "Бүх эрх хуулиар хамгаалагдсан." : "All rights reserved."}</p><span>{mn ? "ЗАЙСАН · УЛААНБААТАР · МОНГОЛ" : "ZAISAN · ULAANBAATAR · MONGOLIA"}</span><a href="#home">{mn ? "Дээш" : "Back to top"}<ArrowUpRight size={15} /></a></div></div></footer>;
}

export function BogdWebsite() {
  const [language, setLanguage] = useState<Language>("mn");
  const [selection, setSelection] = useState<LightboxSelection | null>(null);
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("bogd-language");
      if (saved === "mn" || saved === "en") queueMicrotask(() => setLanguage(saved));
    } catch { /* The website works when browser storage is disabled. */ }
  }, []);
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  function changeLanguage(next: Language) {
    setLanguage(next);
    try { window.localStorage.setItem("bogd-language", next); } catch { /* The website works when browser storage is disabled. */ }
  }
  const openLightbox = (images: GalleryImage[], index: number) => setSelection({ images, index });

  return <><a className="skip-link" href="#main-content">{language === "mn" ? "Үндсэн агуулга руу" : "Skip to content"}</a><Navigation language={language} setLanguage={changeLanguage} /><main id="main-content"><Hero language={language} /><About language={language} openLightbox={openLightbox} /><Features language={language} /><ApartmentSelection language={language} openLightbox={openLightbox} /><Location language={language} /><Payment language={language} /><Contact language={language} /></main><Footer language={language} /><Lightbox selection={selection} onClose={() => setSelection(null)} language={language} /></>;
}
