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
export const APP_VERSION = '0.9.12';
// Magic-carpet cruise (m/s). v0.6.6 is ~18% faster than the previous 2.35, still one eased motion.
// v0.9.10: doubled (was 2.35 * 1.18 = 2.77 m/s), with longer ease in and out
export const CARPET_CRUISE = 2.35 * 1.18 * 2;
// Door openings sit just under the storey soffit so they read as walk-through portals, not windows.
export const STOREY_HW = 4.4;
export const STOREY_HL = 5.4;
export const DOOR_HEAD = 0.18;
export const DOOR_H_LOBBY = STOREY_HL - DOOR_HEAD;
export const DOOR_H_WING = STOREY_HW - DOOR_HEAD;
export const contactLine = (lang) => `${OWNER} · ${AREA[lang]} · NIF ${NIF} · Tel. ${PHONE} · ${EMAIL}`;
