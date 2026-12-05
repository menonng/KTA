// Weather state shared by the surface shaders (roads, pavements, roofs).
export const SURFACE = { uWet: { value: 0 }, uSnow: { value: 0 }, /** seconds, wraps every 1000 s (rain ripples) */ uTime: { value: 0 } };
