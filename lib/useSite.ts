"use client";

/** Bharat Organic Expo's contact for the chat widget (the backend's /chat/config helpline, saved in admin, comes first) */
const SITE_CONTACT = {
  name: "Bharat Organic Expo",
  phone: "+91 96549 00525",
  email: "info@namogangewellness.com",
};

export function useSiteContact() {
  return {
    name: SITE_CONTACT.name,
    phone: SITE_CONTACT.phone,
    phoneHref: `tel:${SITE_CONTACT.phone.replace(/\s+/g, "")}`,
    email: SITE_CONTACT.email,
    whatsappHref: `https://wa.me/${SITE_CONTACT.phone.replace(/\D/g, "")}`,
  };
}
