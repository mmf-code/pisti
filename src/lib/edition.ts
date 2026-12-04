/**
 * The open-source edition has the interface, the kit format and four frozen example kits.
 * The engine that reads shops, analyses reviews and makes media is not part of it.
 * These lines are shown where the interface asks for something the engine would do.
 */
export const NO_ENGINE = {
  scan: "Bu açık kaynak sürümde canlı tarama yok. Aşağıdaki hazır kitleri açabilirsiniz.",
  ask: "Bu açık kaynak sürümde ajan soru cevaplamıyor. Kitin verisi ekranda duruyor.",
  edit: "Bu açık kaynak sürümde görsel düzenleme yok.",
} as const;
