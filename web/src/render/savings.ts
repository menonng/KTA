// Work a frame can do without, for the same picture: one switch each, so that the same frame can be
// drawn both ways in one page and compared pixel by pixel (tools/checks/samepicture.mjs).
//   ?nosaving=shadowColor   start with it off;   __kta.saving.shadowColor = false   switch in play
export const SAVING = {
  /** Shadow maps keep no colour (render/depthonly.ts). */
  shadowColor: true,
};

for (const k of (new URLSearchParams(location.search).get('nosaving') ?? '').split(',')) if (k in SAVING) SAVING[k as keyof typeof SAVING] = false;
