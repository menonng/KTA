// Math.hypot without the garbage. The engine's own takes any number of arguments through an array it
// makes for every call: about 1.9 MB a frame in a crowded street (the game measures distances by the
// ten thousand), and the collector's pauses that go with it. Up to four numbers, plain; no caller here
// passes more, and none needs the guard against overflow. Imported first by main.ts.
Math.hypot = (x = 0, y = 0, z = 0, w = 0) => Math.sqrt(x * x + y * y + z * z + w * w);
export {};
