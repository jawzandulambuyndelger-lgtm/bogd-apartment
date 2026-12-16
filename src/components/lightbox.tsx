"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowDownToLine, ChevronLeft, ChevronRight, Maximize2, Minus, X, ZoomIn } from "lucide-react";
import type { GalleryImage, Language } from "@/lib/project";

export type LightboxSelection = { images: GalleryImage[]; index: number };

export function Lightbox({ selection, onClose, language }: { selection: LightboxSelection | null; onClose: () => void; language: Language }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [offset, setOffset] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const mn = language === "mn";
  const images = selection?.images ?? [];
  const index = images.length ? ((selection?.index ?? 0) + offset + images.length * 1000) % images.length : 0;
  const current = images[index];

  useEffect(() => {
    const element = dialog.current;
    if (!selection || !element) return;
    element.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { element.close(); document.body.style.overflow = previous; };
  }, [selection]);

  const close = () => { setOffset(0); setZoomed(false); onClose(); };
  const move = (direction: number) => { setOffset((value) => value + direction); setZoomed(false); };

  return <dialog ref={dialog} className={`lightbox ${current?.apartment ? "has-details" : ""}`} aria-labelledby="lightbox-title" onCancel={close} onClick={(event) => { if (event.target === event.currentTarget) close(); }} onKeyDown={(event) => {
    if (event.key === "ArrowLeft" && images.length > 1) { event.preventDefault(); move(-1); }
    if (event.key === "ArrowRight" && images.length > 1) { event.preventDefault(); move(1); }
  }}>
    {current && <div className="lightbox-shell">
      <div className="lightbox-toolbar"><span className="eyebrow">BOGD APARTMENT <span className="lightbox-count" aria-live="polite">{String(index + 1).padStart(2, "0")} / {String(images.length).padStart(2, "0")}</span></span><div className="lightbox-tools"><button type="button" className="icon-button" onClick={() => setZoomed(!zoomed)} aria-label={zoomed ? (mn ? "Зураг багасгах" : "Zoom out") : (mn ? "Зураг томруулах" : "Zoom in")} aria-pressed={zoomed}>{zoomed ? <Minus size={20} /> : <ZoomIn size={20} />}</button><a className="icon-button" href={current.original} download aria-label={mn ? "Эх зураг татах" : "Download original image"}><ArrowDownToLine size={20} /></a><button type="button" className="icon-button lightbox-close" onClick={close} aria-label={mn ? "Хаах" : "Close"} autoFocus><X size={24} /></button></div></div>
      <div className="lightbox-body">
        <div className={`lightbox-image-viewport ${zoomed ? "is-zoomed" : ""}`}>
          <button type="button" className="lightbox-image-button" onClick={() => setZoomed(!zoomed)} aria-label={zoomed ? (mn ? "Зураг багасгах" : "Zoom out") : (mn ? "Зураг томруулах" : "Zoom in")}><Image src={current.image} alt={current.title} sizes="(max-width: 760px) 94vw, 75vw" className="lightbox-image" /></button>
        </div>
        {current.apartment && <aside className="apartment-details"><span className="eyebrow">{mn ? "ОРОН СУУЦНЫ СОНГОЛТ" : "YOUR RESIDENCE"}</span><h2 id="lightbox-title">{current.apartment.area}<span> м²</span></h2><p className="details-room-count">{current.apartment.rooms} {mn ? "өрөө орон сууц" : "room apartment"}</p><dl><div><dt>{mn ? "Нийт талбай" : "Total area"}</dt><dd>{current.apartment.area} м²</dd></div><div><dt>{mn ? "Өрөөний тоо" : "Rooms"}</dt><dd>{current.apartment.rooms}</dd></div><div><dt>{mn ? "Байршил" : "Location"}</dt><dd>{mn ? "Зайсан" : "Zaisan"}</dd></div><div><dt>{mn ? "Төлөвлөсөн хүлээлгэн өгөх" : "Planned handover"}</dt><dd>{mn ? "2027 · II улирал" : "2027 · 2nd quarter"}</dd></div></dl><p className="details-note">{mn ? "Үнэ болон борлуулалтын мэдээллийг борлуулалтын албанаас лавлана уу." : "Contact the sales office for pricing and current sales information."}</p></aside>}
      </div>
      <div className="lightbox-bottom">{!current.apartment && <h2 id="lightbox-title">{current.title}</h2>}{current.apartment && <span><Maximize2 size={13} /> {mn ? "Зураг дээр дарж томруулна уу" : "Click the image to zoom"}</span>}{images.length > 1 && <div className="lightbox-pagination"><button type="button" className="icon-button" onClick={() => move(-1)} aria-label={mn ? "Өмнөх зураг" : "Previous image"}><ChevronLeft size={22} /></button><button type="button" className="icon-button" onClick={() => move(1)} aria-label={mn ? "Дараах зураг" : "Next image"}><ChevronRight size={22} /></button></div>}</div>
    </div>}
  </dialog>;
}
