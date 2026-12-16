/** Único punto con el número de WhatsApp de la academia y el formato de mensajes pre-armados. */
import type { Lang } from "../i18n";

const WHATSAPP_NUMBER = "573203426558";

export const whatsappURL = (message: string) =>
  "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(message);

export const planWhatsappURL = (planName: string, price: string, lang: Lang = "es") =>
  whatsappURL(
    lang === "en"
      ? 'Hi! I\'d like information about the "' + planName + '" plan (' + price + "/month) at Felinas Academy"
      : '¡Hola! Quiero información sobre el plan "' + planName + '" (' + price + "/mes) de Felinas Academia",
  );

export const singleClassWhatsappURL = (discipline: string, price: string, lang: Lang = "es") =>
  whatsappURL(
    lang === "en"
      ? "Hi! I'd like to book a single " + discipline + " class (" + price + ") at Felinas Academy"
      : "¡Hola! Quiero reservar una clase individual de " + discipline + " (" + price + ") en Felinas Academia",
  );
