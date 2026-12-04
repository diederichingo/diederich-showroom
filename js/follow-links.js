// v0.6.6 — data for the final 365 card: “Siga a jornada / Follow the journey”.
// Add a row to FOLLOW_LINKS to show another button. Do not invent URLs:
// only addresses taken from the public 365 / Echo site (about-me social cards),
// the plaza LIVE_URL, or /workspace/aperto-analysis findings (verified 4 Dec 2026).
// PT labels are PT-DRAFT.

export const FOLLOW_CARD = {
  id: 'days_follow',
  voiceId: 'd365-card-20-follow',
  title: { en: 'Follow the journey', pt: 'Siga a jornada' },
  short: {
    en: 'Walk with me on the channels, and on the 365 Days website.',
    pt: 'Acompanhe-me nos canais e no sítio 365 Days.',
  },
};

// Official Echo of Coherence about-me social cards + the public 365 Days page.
export const FOLLOW_LINKS = [
  { id: 'facebook',  href: 'https://www.facebook.com/echoofcoherence',      label: { en: 'Facebook',  pt: 'Facebook' },  icon: 'facebook' },
  { id: 'instagram', href: 'https://www.instagram.com/echoofcoherence',     label: { en: 'Instagram', pt: 'Instagram' }, icon: 'instagram' },
  { id: 'youtube',   href: 'https://youtube.com/@echoofcoherence',          label: { en: 'YouTube',   pt: 'YouTube' },   icon: 'youtube' },
  { id: 'website',   href: 'https://echoofcoherence.world/365-days',        label: { en: '365 Days',  pt: '365 Days' },  icon: 'website' },
];

// Simple monochrome glyphs, sized in CSS. Kept here so a new link can reuse an icon.
export const FOLLOW_ICONS = {
  facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14 8h3V4h-3c-2.8 0-5 2.2-5 5v2H6v4h3v7h4v-7h3l1-4h-4V9c0-.6.4-1 1-1z"/></svg>',
  instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm5 5.2A3.8 3.8 0 1 0 15.8 12 3.8 3.8 0 0 0 12 8.2zm6.4-.9a1.1 1.1 0 1 0 1.1 1.1 1.1 1.1 0 0 0-1.1-1.1zM12 9.5A2.5 2.5 0 1 1 9.5 12 2.5 2.5 0 0 1 12 9.5z"/></svg>',
  youtube: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M23 12.2s0-3.3-.4-4.8c-.2-1.1-1.1-2-2.2-2.2C18.6 4.8 12 4.8 12 4.8s-6.6 0-8.4.4C2.5 5.4 1.6 6.3 1.4 7.4 1 8.9 1 12.2 1 12.2s0 3.3.4 4.8c.2 1.1 1.1 2 2.2 2.2 1.8.4 8.4.4 8.4.4s6.6 0 8.4-.4c1.1-.2 2-1.1 2.2-2.2.4-1.5.4-4.8.4-4.8zM9.8 15.6V8.8l6.4 3.4-6.4 3.4z"/></svg>',
  website: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm7.4 9h-3.2a15 15 0 0 0-1.1-5 8.1 8.1 0 0 1 4.3 5zM12 4.1c.7 1 1.6 2.7 2 4.9H10c.4-2.2 1.3-3.9 2-4.9zM4.1 13h3.2a15 15 0 0 0 1.1 5 8.1 8.1 0 0 1-4.3-5zm3.2-2H4.1a8.1 8.1 0 0 1 4.3-5 15 15 0 0 0-1.1 5zM12 19.9c-.7-1-1.6-2.7-2-4.9h4c-.4 2.2-1.3 3.9-2 4.9zm2.6-6.9h-5.2a13 13 0 0 1-1.1-5h7.4a13 13 0 0 1-1.1 5zm.1 2a13 13 0 0 1 1.1 5 8.1 8.1 0 0 1-4.3 0 13 13 0 0 1 1.1-5 13 13 0 0 1 2.1 0z"/></svg>',
};
