import type { Insight } from "./kit";

export type About = "product" | "seller";

const SELLER = /kargo|teslim|paket|ambalaj|gönderi|fatura|satıcı|destek|müşteri hizmet|orijinal|sahte/;
const PRODUCT = /kalite|kullanım|boyut|ölçü|renk|malzeme|parça|köpük|yalıtım|ısı|performans|tasarım|garanti|lezzet/;

export function aboutOf(ins: Pick<Insight, "title" | "detail"> & { about?: About }): About {
  if (ins.about) return ins.about;
  const title = ins.title.toLocaleLowerCase("tr");
  if (SELLER.test(title)) return "seller";
  if (PRODUCT.test(title)) return "product";
  return SELLER.test(ins.detail.toLocaleLowerCase("tr")) ? "seller" : "product";
}

export function splitByAbout<T extends Pick<Insight, "title" | "detail"> & { about?: About }>(list: T[]) {
  const all = list.map((ins, index) => ({ ins, index }));
  return {
    product: all.filter(({ ins }) => aboutOf(ins) === "product"),
    seller: all.filter(({ ins }) => aboutOf(ins) === "seller"),
  };
}
