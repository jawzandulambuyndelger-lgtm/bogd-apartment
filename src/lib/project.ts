import building from "../../public/images/bogd/01-bogd-building-render.webp";
import plan4080 from "../../public/images/bogd/02-floorplan-40-80m2-2room.webp";
import plan4186 from "../../public/images/bogd/03-floorplan-41-86m2-2room.webp";
import plan4547 from "../../public/images/bogd/08-floorplan-81-28m2-3room.webp";
import plan5121 from "../../public/images/bogd/04-floorplan-45-47m2-2room.webp";
import plan5335 from "../../public/images/bogd/06-floorplan-53-35m2-2room.webp";
import plan7914 from "../../public/images/bogd/07-floorplan-79-14m2-3room.webp";
import plan8128 from "../../public/images/bogd/05-floorplan-51-21m2-2room.webp";
import type { StaticImageData } from "next/image";

export type Language = "mn" | "en";
export type Apartment = { id: string; area: string; rooms: 2 | 3; image: StaticImageData; original: string };
export type GalleryImage = { image: StaticImageData; original: string; title: string; apartment?: Apartment };

export const projectImages = { building };
// Match the areas and room counts printed inside the original images, as
// confirmed by the user. Filenames are preserved despite three naming conflicts.
export const apartments: Apartment[] = [
  { id: "A01", area: "40.80", rooms: 2, image: plan4080, original: "/images/bogd/02-floorplan-40-80m2-2room.webp" },
  { id: "A02", area: "41.86", rooms: 2, image: plan4186, original: "/images/bogd/03-floorplan-41-86m2-2room.webp" },
  { id: "A03", area: "45.47", rooms: 2, image: plan4547, original: "/images/bogd/08-floorplan-81-28m2-3room.webp" },
  { id: "A04", area: "51.21", rooms: 2, image: plan5121, original: "/images/bogd/04-floorplan-45-47m2-2room.webp" },
  { id: "A05", area: "53.35", rooms: 2, image: plan5335, original: "/images/bogd/06-floorplan-53-35m2-2room.webp" },
  { id: "B01", area: "79.14", rooms: 3, image: plan7914, original: "/images/bogd/07-floorplan-79-14m2-3room.webp" },
  { id: "B02", area: "81.28", rooms: 3, image: plan8128, original: "/images/bogd/05-floorplan-51-21m2-2room.webp" },
];

export const phones = ["9910-9264", "9905-7949", "8003-4422"];
export const facebook = "https://www.facebook.com/Bogdapartment";
export const mapQuery = "ХААИС, Зайсан, Хан-Уул, Улаанбаатар, Монгол";
export const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`;

export const navigation = [
  { id: "home", mn: "Нүүр", en: "Home" },
  { id: "about", mn: "Төслийн тухай", en: "The project" },
  { id: "apartments", mn: "План зураг", en: "Floor plans" },
  { id: "location", mn: "Байршил", en: "Location" },
  { id: "payment", mn: "Төлбөрийн нөхцөл", en: "Payment" },
  { id: "contact", mn: "Холбоо барих", en: "Contact" },
] as const;

export const destinations = [
  { mn: "Golden Buddha", en: "Golden Buddha", time: "6", type: "landmark" },
  { mn: "Туул гол", en: "Tuul River", time: "8–10", type: "nature" },
  { mn: "Zaisan Hill Complex", en: "Zaisan Hill Complex", time: "10", type: "landmark" },
  { mn: "Зайсан толгой", en: "Zaisan Monument", time: "10–15", type: "nature" },
  { mn: "35-р цэцэрлэг", en: "Kindergarten No. 35", time: "5–8", type: "school" },
  { mn: "32-р сургууль", en: "School No. 32", time: "3–5", type: "school" },
  { mn: "Автобусны буудал", en: "Bus stop", time: "3–5", type: "transport" },
] as const;
