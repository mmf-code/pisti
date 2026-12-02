import { test } from "node:test";
import assert from "node:assert/strict";
import { aboutOf, splitByAbout } from "./review-about.ts";

const ins = (title: string, detail = "") => ({ title, detail, mentions: 1, evidence: [] });

const CASES: [string, string, "product" | "seller"][] = [
  ["Ürün Kalitesi ve Sağlamlık", "Kullanıcılar ürünün genel kalitesinden memnun kaldıklarını belirtmiştir.", "product"],
  ["Geniş ve Derin Boyut", "Geniş iç hacmi yemek, pilav ve kızartma için kullanım kolaylığı sağlamaktadır.", "product"],
  ["Güvenli ve Özenli Paketleme", "Siparişlerin hasarsız ve özenli şekilde ambalajlanarak teslim edildiğini vurgulamıştır.", "seller"],
  ["Üründe Çizik ve Hasar", "Kargo sürecinde yetersiz ambalajlama nedeniyle ürünler çizikli ve hasarlı ulaşmaktadır.", "seller"],
  ["Yanlış ve Eksik Ürün", "Sipariş edilen ürünlerin eksik veya yanlış gönderilmesi ve iade süreçleri mağduriyet yaratmaktadır.", "seller"],
  ["Boyut ve Model Uyuşmazlığı", "Bazı alıcılar ürünün beklenen boyutlardan farklı geldiğini aktarmıştır.", "product"],
  ["Orijinallik ve Kargo Güvenliği", "Müşteriler ürünün orijinal olup olmadığını araştırmaktadır.", "seller"],
  ["Ölçü ve Boyut Tereddüdü", "Alıcılar ürünün fiziksel boyutlarının ne kadar olduğunu merak etmektedir.", "product"],
  ["Yüzey Çizikleri ve Uygunluk", "Alıcılar tava yüzeyindeki çiziklerin kullanım ömrünü etkileyip etkilemeyeceğini merak etmektedir.", "product"],
  ["Köpüklü kahve kalitesi", "Müşteriler makinenin köpüklü kahve çıkardığını sıkça vurguluyor.", "product"],
  ["Kullanım kolaylığı", "Kullanıcılar cihazın günlük kullanımını pratik buluyor.", "product"],
  ["Hızlı ve sağlam teslimat", "Siparişlerin hızlı ve düzgün paketlenmiş şekilde ulaştığı belirtiliyor.", "seller"],
  ["Köpük tutarsızlığı", "Birden fazla fincan hazırlandığında köpüğün oluşmadığını belirtiyor.", "product"],
  ["Renk uyuşmazlığı", "Teslim edilen ürünün rengi beklenen tondan farklı çıkıyor.", "product"],
  ["Fatura gönderim gecikmesi", "Satış sonrası evrak taleplerinin yanıtlanması gecikiyor.", "seller"],
  ["Cezve malzemesi sorgusu", "Alıcılar cezvenin çelik mi plastik mi olduğunu merak ediyor.", "product"],
  ["Süt kahvesi yapımı", "Makinenin süt içeren kahve yapıp yapamadığını soruyor.", "product"],
  ["Yüksek Ürün Kalitesi", "Lego kalitesinden genel olarak memnun kalındığı belirtiliyor.", "product"],
  ["Sağlam Paketleme ve Hız", "Kargolama sürecinin hızlı ve paketlemenin sağlam olduğu ifade ediliyor.", "seller"],
  ["Eksik ve Kırık Parça", "Kutulardan eksik parça çıktığı ve bazı parçaların kırık teslim edildiği belirtiliyor.", "product"],
  ["Küçük Parça Boyutu", "Parçaların boyutunun beklenenden küçük olduğu ifade ediliyor.", "product"],
  ["Hasarlı Kutu Gönderimi", "Kutuların kırık veya kapaklarının hasarlı şekilde gönderilmesi hayal kırıklığı yaratmaktadır.", "seller"],
  ["Orijinallik ve Kargo", "Kutunun orijinal olup olmadığı ve kargoda zarar görüp görmeyeceği sorgulanmaktadır.", "seller"],
  ["Üstün ısı yalıtımı", "Müşteriler termosun sıcaklığı uzun süre koruduğunu bildiriyor.", "product"],
  ["Özensiz paketleme ve hasar", "Ürünün kargoda ezildiğini veya kutusunun hasarlı geldiğini bildiriyor.", "seller"],
  ["Orijinallik şüphesi", "Çok sayıda müşteri ürünün sahte olduğundan şüpheleniyor.", "seller"],
  ["Yetersiz ısı yalıtımı", "Termosun iddia edilen süre kadar sıcaklığı koruyamadığını belirtiyor.", "product"],
  ["Garanti kaydı sorunu", "QR kod okutma ve ömür boyu garanti kaydının geçerliliğini merak ediyor.", "product"],
  ["Hasar sonrası destek talebi", "Hasarlı ürün alan müşteriler satıcıdan parça değişimi veya iade konusunda destek istiyor.", "seller"],
];

for (const [title, detail, want] of CASES) {
  test(`${title} → ${want}`, () => assert.equal(aboutOf(ins(title, detail)), want));
}

test("a topic the model already tagged keeps its tag", () => {
  assert.equal(aboutOf({ ...ins("Kargo hızı"), about: "product" }), "product");
  assert.equal(aboutOf({ ...ins("Köpük kalitesi"), about: "seller" }), "seller");
});

test("splitByAbout keeps each topic's own index and order", () => {
  const list = [ins("Köpük kalitesi"), ins("Hızlı teslimat"), ins("Kullanım kolaylığı")];
  const { product, seller } = splitByAbout(list);
  assert.deepEqual(product.map((x) => x.index), [0, 2]);
  assert.deepEqual(seller.map((x) => x.index), [1]);
});
