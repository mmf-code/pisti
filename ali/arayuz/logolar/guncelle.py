"""Site logolarını indirir ve siteler.js kaydını yazar.

Liste, 15 test ürününün Akakçe sayfalarında çıkan bütün mağazalardan derlendi.
Yeni site eklemek için SITELER'e satır ekleyip çalıştır: python3 guncelle.py
"""
import json, os, urllib.request

SITELER = [  # (alan adı, görünen ad, test ürünlerinde kaç kez çıktı)
    ("hepsiburada.com", "Hepsiburada", 13), ("n11.com", "n11", 13),
    ("amazon.com.tr", "Amazon", 12), ("pttavm.com", "PttAVM", 12),
    ("idefix.com", "idefix", 12), ("pazarama.com", "Pazarama", 11),
    ("trendyol.com", "Trendyol", 9), ("teknosa.com", "Teknosa", 7),
    ("koctas.com.tr", "Koçtaş", 4), ("boyner.com.tr", "Boyner", 3),
    ("dr.com.tr", "D&R", 3), ("mediamarkt.com.tr", "MediaMarkt", 3),
    ("avansas.com", "Avansas", 2), ("beymen.com", "Beymen", 2),
    ("evkur.com.tr", "Evkur", 2), ("hepegitim.com", "Hepegitim", 2),
    ("troyestore.com", "Troy", 2), ("ozdilekteyim.com", "Özdilekteyim", 2),
    ("a101.com.tr", "A101", 1), ("adoreoyuncak.com", "Adore Oyuncak", 1),
    ("arzum.com.tr", "Arzum", 1), ("bizdehesapli.com", "Bizdehesapli", 1),
    ("bonaliva.com", "Bona Liva", 1), ("carrefoursa.com", "CarrefourSA", 1),
    ("decathlon.com.tr", "Decathlon", 1), ("gamemar.com", "Gamemar", 1),
    ("kitapyurdu.com", "Kitapyurdu", 1), ("medecza.com", "Medecza", 1),
    ("migros.com.tr", "Migros", 1), ("moderneczane.com", "Modern Eczane", 1),
    ("nezih.com.tr", "Nezih", 1), ("petzen.com.tr", "Petzen", 1),
    ("reeder.com.tr", "Reeder", 1), ("sadecekitap.com", "Sadecekitap", 1),
    ("toysall.com", "Toysall", 1), ("turkcell.com.tr", "Turkcell", 1),
    ("ucuzbudur.com", "Ucuzbudur", 1), ("vatanbilgisayar.com", "Vatan", 1),
    ("e-bebek.com", "ebebek", 1), ("exbilisim.com", "Exbilişim", 1),
    ("ciceksepeti.com", "ÇiçekSepeti", 1), ("itopya.com", "İtopya", 1),
    ("petlebi.com", "Petlebi", 1), ("toyzzshop.com", "Toyzz Shop", 1),
]

KLASOR = os.path.dirname(os.path.abspath(__file__))
UA = {"User-Agent": "Mozilla/5.0"}

kayit = {}
for alan, ad, sayi in SITELER:
    dosya = f"{alan}.png"
    yol = os.path.join(KLASOR, dosya)
    if not os.path.exists(yol):
        try:
            u = f"https://www.google.com/s2/favicons?domain={alan}&sz=128"
            veri = urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=20).read()
            open(yol, "wb").write(veri)
        except Exception as e:
            print("logo yok:", alan, e)
            dosya = None
    kayit[alan] = {"ad": ad, "logo": f"logolar/{dosya}" if dosya else None, "sayi": sayi}

with open(os.path.join(KLASOR, "siteler.js"), "w") as f:
    f.write("// guncelle.py yazar, elle düzenleme.\nwindow.SITELER = ")
    json.dump(kayit, f, ensure_ascii=False, indent=1)
    f.write(";\n")
print(len(kayit), "site yazıldı")
