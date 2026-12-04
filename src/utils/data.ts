import type { FeatureHotel } from "../domain/models/FeatureHotel";

export interface HeroSectionData {
  accent: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  imageAlt: string;
  badgeText: string;
  linkText: string;
  linkHref: string;
}

export interface BioSectionData {
  name: string;
  subtitle: string;
  description: string;
  descriptionHtml?: string;
  signature: string;
  imageUrl: string;
  imageAlt: string;
}

export interface HotelSectionData {
  title: string;
  description: string;
  imageUrl: string;
  features: FeatureHotel[];
}

export interface CtaSectionData {
  title: string;
  text: string;
  buttonText: string;
  imageUrl: string;
  phone: string;
}

export interface ContactSectionData {
  phone: string;
  email: string;
  instagram: string;
  address: string;
}

export interface LandingSectionsData {
  hero: HeroSectionData;
  bio: BioSectionData;
  hotel: HotelSectionData;
  cta: CtaSectionData;
  contact: ContactSectionData;
}

export const hotelFeatures: FeatureHotel[] = [
  { icon: "renovacion", label: "Renovación" },
  { icon: "alivio", label: "Alivio" },
  { icon: "vitalidad", label: "Vitalidad" },
];

export const contactInfo: ContactSectionData = {
  phone: "+56 9 6356 4897",
  email: "annetesepulvedal@gmail.com",
  instagram: "@anami_masoterapia_",
  address: "Newuen Antu 962, Temuco / Manuel Ladino Curiqueo 1212, Padre las Casas",
};

export const defaultLandingSections: LandingSectionsData = {
  hero: {
    accent: "Natural",
    title: "Bienestar y equilibrio",
    subtitle:
      "Masoterapia profesional en Temuco y Padre las Casas. Un espacio diseñado para reconectar con tu cuerpo.",
    imageUrl: "https://i.imgur.com/G48cSaP.jpeg",
    imageAlt: "Anami Masoterapia Hero",
    badgeText: "Relax &\nRenew",
    linkText: "Conoce más",
    linkHref: "#servicios",
  },
  bio: {
    name: "Hola, soy Anette",
    subtitle: "Masoterapeuta Certificada",
    description:
      "El masaje no es solo una técnica, es una forma de comunicación silenciosa. Con 3 años de experiencia, me dedico a crear espacios de pausa en un mundo acelerado, especializándome en aliviar la tensión crónica y restaurar la vitalidad.",
    signature: "Anette L.",
    imageUrl: "/images/p2-s2-1.jpeg",
    imageAlt:
      "Anette L., masoterapeuta certificada de Anami Masoterapia en Temuco y Padre las Casas",
  },
  hotel: {
    title: "Experiencia Tierra del Sur",
    description:
      "Complementa tu estadía con un masaje express. Sesiones diseñadas para revitalizar tu energía después de un día de turismo o spa. El complemento perfecto para tu descanso.",
    imageUrl:
      "https://raw.githubusercontent.com/IkedaDev/anami-masoterapia-old/refs/heads/main/src/assets/images/p3-s1-1.jpg",
    features: hotelFeatures,
  },
  cta: {
    title: "Reserva tu momento",
    text: "Regálate un respiro y desconecta del estrés diario. Un espacio diseñado para tu bienestar total.",
    buttonText: "Agendar ahora",
    imageUrl: "https://i.imgur.com/d3kIHg2.jpeg",
    phone: "56963564897",
  },
  contact: contactInfo,
};
