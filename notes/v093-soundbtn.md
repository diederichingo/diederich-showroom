# v0.9.3 DRAFT: sound-button clarity (AP-26), branch v093-soundbtn
DRAFT ONLY. Not pushed, not published, not merged, no version bump (version.json still 0.9.2).

## What changed (vs main 04cd293)
- Sound toggles show the STATE, not the action. Story bar (#sSpeak), Settings (#setSpeak), Days cards (.dcSpeak):
  - on: "🔊 Sound on" / "🔊 Som ligado"
  - off: "🔇 Sound off, tap to turn on" / "🔇 Som desligado, toque para ligar"
- New small "Sound is off" chip (#sndOffChip) on the landing (bilingual "🔇 Som desligado · Sound is off", top centre)
  and on the start page (in the bottom "How would you like to visit?" card, current language). Only when sound is off.
  A tap on the chip turns sound on (same toggleSpeak path). Hidden elsewhere (story, free walk, Days cards).
- Days cards on phones: the longer label sits centred above the play / dots / back row; hint moved up.
  The global "Tap to hear" recovery pill is kept (6dabd97 removed the rule that hid it).
- Story bar on phones: the sound button gets its own row above the other story buttons, so the long off label fits.
- js/speak.js and assets/voice unchanged. Audio logic unchanged.

## Saved setting (ds-speak)
- The only writer is speak.js setMuted (unchanged). It is reached only from toggleSpeak, which is called only by
  click handlers: story-bar/Settings sound button, Days cards sound button, and the new chip (only when muted).
- Test with a localStorage spy (/workspace/soundbtn-draft/_sndpill.mjs): boot, opening Days cards, reload,
  landing -> start page -> Days cards with saved '0': no writes from the app; saved '0' stayed '0'.

## Checks (logs in /workspace/soundbtn-draft/)
- Label/chip phone check sndbtn2.log: 33/33.
- voice-unlock5.log: 126 passed, 0 failed, complete (incl. Platform EN + PT).
  voice-unlock3 and voice-unlock4 stopped at 107/0 at the same point, just before the Platform PT section:
  the `timeout 775` wrapper killed the run after 775 s (log times 15:14:29 and 15:28:36). Not a draft failure.
- Phone regress: 34/34. Draw calls max 327 (workshop) <= 333.
- Desktop regress: 34/34. Draw calls max 706 (nursery) <= 737.
- nav-check phone: 68/68.
- Days cards pill (sndpill.log): with simulated blocked autoplay, sound on: "Tap to hear" / "Toque para ouvir" pill
  visible on the Days cards, EN + PT; pill 768-802, sound toggle 725-762 (6 px gap, no overlap).
