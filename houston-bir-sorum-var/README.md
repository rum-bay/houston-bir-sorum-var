# Houston, Bir Sorum Var

Uzayda günlük yaşamı soruyorsun, sistem cevabın verildiği **hazır video anını** (10-60 sn) oynatıyor. Soru anında metin, ses veya video üretilmiyor.

-- **Canlı uygulama:** https://VERCEL-ADRESIN.vercel.app
- **Demo video:** https://youtu.be/VIDEO-KODUN
- **Sözleşme ve eşikler:** [SPEC.md](SPEC.md)
- **Ölçümler:** [eval_report.md](eval_report.md)

## Kurulum

Node.js 20.12 veya üstü yeterli, paket kurulumu yok. Bu klasörün içinde:

```bash
cp .env.example .env    # sonra GEMINI_API_KEY değerini .env içine yazın
npm test
npm run dev             # http://localhost:3000
```

Ölçüm için: `npm run eval`

## Nasıl karar veriyor?

1. **Ön katman (`src/guvenlik.mjs`, `src/anahtar.mjs`):** Boş, çok uzun ve saldırı içeren girdiler yedeğe düşer. Uzay bağlamı açık olan ve tek bir klibe uyan sorular anahtar kelimeyle çözülür. LLM çağrılmaz.
2. **Seçici (`src/gemini.mjs`):** Kalan sorular `gemini-decision-2` modeline gider. Bu model metin üretemez, yalnızca verilen `clip_id` seçeneklerinden birini ve olasılığını döndürür. Modele soru ile `clip_id + title + tags` listesi ve sabit bir seçim yönergesi gider.
3. **Yedek (`src/yonlendirici.mjs`):** API hatası, 2 sn zaman aşımı, katalog dışı `clip_id` veya 0,5'in altında güven gelirse yedek klip oynar.

`src/cevap.mjs` son kilittir: yalnızca altı sözleşme alanını döndürür ve katalogda olmayan her `clip_id`'yi yedeğe çevirir.

Kendine zarar verme ifadelerinde klip oynamaz, önceden yazılmış sabit bir destek notu çıkar.

## Nerede yanılıyor?

| Soru seti | Sonuç | Ne işe yarıyor |
|---|---|---|
| Altın set | 35/35 | Kabul eşikleri. Soruları ve anahtar kelimeleri aynı ajan yazdığı için iyimser olabilir. |
| Zor set | 17/20, düzeltmeden sonra 20/20 | Yanıltıcı sorular. Üç yanlış bu sete bakılarak düzeltildi, artık regresyon seti. |
| Kontrol seti | **18/20 (%90)** | Düzeltmeden önce commit'lendi, buna göre ayar yapılmadı. En güvenilir ölçü bu. |

- **Ön katman bağlamı anlamıyor:** Kontrol setindeki iki yanlış da buradan geldi. "Astronot olmak için hangi sporları yapmalıyım?" spor klibini, "Uzay kampında çocuklar nerede uyuyor?" uyku klibini açtı. Anahtar kelime tuttuğu için bu sorular Gemini'ye hiç gitmedi. Kontrol seti bağımsız kalsın diye düzeltilmeden bırakıldı.
- **Düzeltilenler:** "özlüyor" kelimesi artık yemek geçmeden klip açmıyor, "nereden alınır" ve "fiyat" gibi alışveriş soruları Gemini'ye gidiyor, gözyaşı klibinin etiketleri genişletildi.
- **Ücretsiz katmanın dakika sınırı var:** Ölçümü hızlandırmak için iki set aynı anda çalıştırılınca 7 soru `HTTP 429` aldı ve yedeğe düştü. Uygulama çökmedi. Ölçüm artık sırayla çalışıyor, ama canlıda aynı dakikada çok kişi sorarsa bazı sorular yine yedeğe düşebilir.

## Katalog nasıl damıtıldı?

YouTube aramasıyla 60'tan fazla aday video tarandı, 33'ünün gömme izni ve altyazısı kontrol edildi. Aralıklar YouTube'un transkript panelindeki zaman damgalarından bulundu ve 10 videodan 20 klip ile 1 yedek seçildi. Klipleri öğrenci onayladı. Klip listesi [klip-adaylari.md](klip-adaylari.md) dosyasındadır. Türkçe kaynaklara öncelik verildi: 15 klip Türkçe, 5 klip İngilizce. İngilizce kliplerin altında önceden yazılmış Türkçe özet görünür.

`transcript` alanı, telif nedeniyle konuşmanın birebir dökümü değil, klipte söylenenlerin kısa özetidir. Birebir döküm, kaynak linkindeki YouTube transkript panelindedir. Videolar indirilmedi, gömme oynatıcıyla `start` ve `end` aralığında oynatılıyor.

## Test ve regresyon

- **Regresyon:** `npm run hazirla` komutu `.githooks/pre-commit` kancasını açar. Her commit'ten önce tüm takım çalışır, kırmızıysa commit atılmaz.
- **TDD:** Her davranış için önce `test(kirmizi)`, sonra `feat(yesil)` commit'i var. Kırmızı testler Node'un `todo` işaretiyle eklendi: test gerçekten başarısız olur, ama takım yeşil kalır. Kod yazılınca işaret kaldırıldı, testlerin içeriği değişmedi. Görmek için: `git log --oneline --grep=kirmizi --grep=yesil`
- **Altın set:** `tests/golden_eval.json` içindeki 35 soru ve beklenen cevaplar, karar motorundan önce commit'lendi.

## AI ajan beyanı

- Claude Code; senaryo seçimi, klip adaylarının bulunması, SPEC, testler, kod ve bu README için kullanıldı.
- Konuyu, yedek klibi ve klip onaylarını öğrenci verdi.
- _Öğrenci dolduracak: Ajanın "bitti" dediği ama bitmemiş olan bir durum oldu mu?_
- _Öğrenci dolduracak: Bunu hangi komutla veya denemeyle fark ettin?_
