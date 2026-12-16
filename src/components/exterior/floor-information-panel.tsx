"use client";

import Image from "next/image";
import { ArrowLeft, ArrowUpRight, Layers3 } from "lucide-react";
import { getFloorLayoutOptions } from "@/lib/floor-allocations";
import type { FloorSelection } from "@/lib/building";
import type { Apartment, Language } from "@/lib/project";

export function FloorInformationPanel({ selection, language, onClose, onPlan }: { selection: FloorSelection; language: Language; onClose: () => void; onPlan: (apartment: Apartment, choices: Apartment[]) => void }) {
  const mn = language === "mn";
  const { verified, plans } = getFloorLayoutOptions(selection);
  function close() {
    onClose();
    const viewer = document.getElementById("exterior-building-viewer");
    viewer?.focus({ preventScroll: true });
    if (window.innerWidth <= 760) viewer?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  return <section className="floor-information-panel" aria-labelledby="floor-information-title" data-block={selection.block} data-floor={selection.floor} data-allocation={verified ? "verified" : "project-options"}>
    <div className="floor-panel-header"><span className="eyebrow">{mn ? "ДАВХРЫН МЭДЭЭЛЭЛ" : "EXPLORE THE FLOOR"}</span><button type="button" className="floor-panel-close" onClick={close}><ArrowLeft size={14} />{mn ? "Барилгыг бүхэлд нь" : "Full building"}</button></div>
    <div className="floor-panel-title" aria-live="polite"><div><span className="floor-block-label">{mn ? "БЛОК" : "BLOCK"} {selection.block}</span><h3 id="floor-information-title">{mn ? `${selection.floor}-р давхар` : `Floor ${selection.floor}`}</h3></div><Layers3 size={31} strokeWidth={1.1} /></div>
    <dl className="floor-panel-facts"><div><dt>{mn ? "Давхрын дугаар" : "Floor number"}</dt><dd>{String(selection.floor).padStart(2, "0")}</dd></div><div><dt>{mn ? "Барилгын блок" : "Building block"}</dt><dd>{selection.block}</dd></div></dl>
    <div className="floor-plan-heading"><h4>{verified ? (mn ? "Давхрын план хуваарилалт" : "Verified floor layouts") : (mn ? "Төслийн план сонголтууд" : "Project layout options")}</h4><span>{String(plans.length).padStart(2, "0")}</span></div>
    {!verified && <p className="floor-allocation-note">{mn ? "Энэ давхрын план хуваарилалт баталгаажаагүй. Доорх зургууд нь төслийн нийт план сонголтууд юм." : "The layout allocation for this floor has not been verified. These are the project's general layout choices."}</p>}
    <div className="floor-plan-list" role="group" aria-label={mn ? "Орон сууцны план сонголтууд" : "Apartment layout choices"}>
      {plans.map((plan) => <button key={plan.id} type="button" className="floor-plan-choice" data-area={plan.area} onClick={() => onPlan(plan, plans)} aria-label={mn ? `${plan.area} м², ${plan.rooms} өрөө — план үзэх` : `View ${plan.area} m², ${plan.rooms} room plan`}><Image src={plan.image} alt={`${plan.area} м² · ${plan.rooms} ${mn ? "өрөөний эх план" : "room original plan"}`} sizes="70px" className="floor-plan-thumbnail" /><span className="floor-plan-choice-copy"><strong>{plan.area}<small> м²</small></strong><span>{plan.rooms} {mn ? "өрөө орон сууц" : "room apartment"}</span><em>{mn ? "План үзэх" : "View plan"}</em></span><ArrowUpRight size={17} strokeWidth={1.5} /></button>)}
      {verified && plans.length === 0 && <p className="floor-empty-plans">{mn ? "Энэ давхарт орон сууцны план заагаагүй байна." : "No residential layouts are assigned to this floor."}</p>}
    </div>
  </section>;
}
