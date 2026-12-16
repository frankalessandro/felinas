/**
 * Datos del negocio para los datos estructurados (schema.org) que lee Google. Tienen que
 * coincidir EXACTAMENTE con el Perfil de Empresa de Google (nombre, teléfono, ciudad): si
 * difieren, Google confía menos en ambos.
 */
import type { Lang } from "../i18n";

export const SITE = "https://felinas-oficial.com";
export const PHONE = "+57 320 342 6558";

export const SOCIAL = [
  "https://www.instagram.com/felinas.oficial",
  "https://www.tiktok.com/@felinas.oficial",
];

const ADDRESS = {
  "@type": "PostalAddress",
  // Falta la dirección exacta (calle y número): agregarla en streetAddress cuando esté
  // confirmada, igual a la del Perfil de Empresa.
  addressLocality: "Palmira",
  addressRegion: "Valle del Cauca",
  addressCountry: "CO",
};

const AREA = ["Palmira", "Cali", "Candelaria"].map((name) => ({ "@type": "City", name }));

const ORG_ID = `${SITE}/#organization`;

/** Felinas como marca: va en la landing y lo referencian las otras dos. */
export const organizationLd = (lang: Lang) => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": ORG_ID,
      name: "Felinas",
      url: `${SITE}/`,
      logo: `${SITE}/favicon-180.png`,
      image: `${SITE}/felinas-og.jpg`,
      telephone: PHONE,
      sameAs: SOCIAL,
      description:
        lang === "en"
          ? "Urban dance academy for women and live show crew in Palmira, Colombia."
          : "Academia de danza urbana para mujeres y grupo de shows en vivo en Palmira, Colombia.",
    },
    {
      "@type": "WebSite",
      "@id": `${SITE}/#website`,
      name: "Felinas",
      url: `${SITE}/`,
      inLanguage: ["es", "en"],
      publisher: { "@id": ORG_ID },
    },
  ],
});

/** La academia es el negocio local: es lo que aparece en Maps y en "academia de baile Palmira". */
export const academyLd = (lang: Lang, url: string) => ({
  "@context": "https://schema.org",
  "@type": ["LocalBusiness", "EducationalOrganization"],
  "@id": `${SITE}/academia/#business`,
  name: "Academia Felinas",
  url,
  image: `${SITE}/felinas-og.jpg`,
  logo: `${SITE}/favicon-180.png`,
  telephone: PHONE,
  priceRange: "$$",
  currenciesAccepted: "COP",
  address: ADDRESS,
  areaServed: AREA,
  sameAs: SOCIAL,
  parentOrganization: { "@id": ORG_ID },
  description:
    lang === "en"
      ? "Urban dance academy for women in Palmira: twerk, hip hop, breaking and flex. Group classes of 6 people max and 1-on-1 private classes."
      : "Academia de danza urbana para mujeres en Palmira: twerk, hip hop, breaking y flex. Clases grupales de máximo 6 personas y clases personalizadas 1 a 1.",
});

/** F Productions: servicio de shows para eventos, sin sede propia. */
export const showLd = (lang: Lang, url: string) => ({
  "@context": "https://schema.org",
  "@type": "PerformingGroup",
  "@id": `${SITE}/show/#group`,
  name: "Felinas F Productions",
  url,
  image: `${SITE}/felinas-og.jpg`,
  telephone: PHONE,
  areaServed: AREA,
  sameAs: SOCIAL,
  parentOrganization: { "@id": ORG_ID },
  description:
    lang === "en"
      ? "Live dance shows, music videos, event hosting and brand modeling for nightclubs, private events and activations."
      : "Shows de baile en vivo, videos musicales, animación de eventos y modelaje para marcas en discotecas, eventos privados y activaciones.",
});
