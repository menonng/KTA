/** Written by scripts/packfiles.mjs: public/ name -> the hashed copy in the build (empty in the dev server). */
declare module 'virtual:packed' {
  export const PACKED: Record<string, string>;
}
