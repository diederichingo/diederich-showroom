// ---- Single place for the things Tom may still change ----
export const BUILDING_NAME = 'Aperto Plaza';              // facade name (may still change)
// Slogan under the name (the name itself is never translated). PT is PT-DRAFT (native check).
export const SLOGAN = { en: 'A handshake that matters', pt: 'Um aperto de mão que conta' };
// Languages offered at the start. Add { code: 'fr', label: 'Français' } / 'de' here and the same keys in content.js; missing texts fall back to English.
export const LANGS = [{ code: 'pt', label: 'Português' }, { code: 'en', label: 'English' }];
export const FACADE_SUB = 'Design · 3D · Oficina · Terrenos';
export const OWNER = 'Ingo Diederich (Tom)';
export const PHONE = '+351 939 082 393';
export const EMAIL = 'info@echoofcoherence.world';
export const AREA = { en: 'Beira Interior, Aldeia de João Pires, Penamacor', pt: 'Beira Interior, Aldeia de João Pires, Penamacor' };
export const NIF = '304071374';
export const APP_VERSION = '0.6.4.2';
export const contactLine = (lang) => `${OWNER} · ${AREA[lang]} · NIF ${NIF} · Tel. ${PHONE} · ${EMAIL}`;
