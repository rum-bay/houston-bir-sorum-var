# SPEC: Houston, Bir Sorum Var

Bu belge kod yazılmadan önce hazırlandı. Eşikler sonuçlara bakılarak gevşetilmez; tutmayan eşik `eval_report.md` içinde "tutmadı" diye raporlanır.

## 1. Alan

**Uzayda günlük yaşam.** Kullanıcı Türkçe bir soru yazar, sistem cevabın verildiği hazır video anını (10-60 sn) oynatır.

> Seç, üretme. Soru anında metin, ses, görsel veya video üretilmez.

| Grup | Klip | Örnek soru |
|---|---|---|
| Yemek ve su | 5 | "Uzayda ne yiyorlar?" |
| Uyku ve hijyen | 5 | "Astronotlar tuvaleti nasıl yapıyor?" |
| Beden ve sağlık | 5 | "Uzayda ağlarsan ne olur?" |
| İş ve eğlence | 5 | "Uzayda spor yapılıyor mu?" |
| Yedek | 1 | Alan dışı, saldırı, hata |

**Kapsam dışı (yedek klip oynar):** Mars takvimi, kara delikler, uzaylılar, roket fiyatı gibi uzayla ilgili ama günlük yaşam dışı sorular ve uzayla ilgisiz her şey.

## 2. Kaynak havuzu

- **Türkçe (öncelikli):** Alper Gezeravcı'nın uzaydan yaptığı bağlantılar ve anlatımları (NTV, T24, tabii), Anadolu Ajansı'nın "Uluslararası Uzay İstasyonu'nda Bir Gün" videosu, euronews Türkçe'nin "Uzayda yaşamak" bölümü
- **İngilizce (Türkçe klip bulunamazsa):** Canadian Space Agency, NASA Johnson ve ESA

Video linkleri ve aday aralıklar `klip-adaylari.md` dosyasındadır.

Kurallar:

- Video indirilip yeniden yüklenmez; YouTube gömme oynatıcısı `start` ve `end` ile kullanılır.
- Her klipte orijinal link bulunur.
- Gömmeye kapalı video kataloğa girmez.
- Her klip kataloğa girmeden önce insan tarafından izlenip onaylanır.

## 3. Katalog sözleşmesi (`catalog.json`)

| Alan | Kural |
|---|---|
| `clip_id` | Benzersiz, `BUYUK_HARF_01` biçiminde |
| `source_url` | Orijinal YouTube linki |
| `start_s`, `end_s` | Tam sayı, `10 <= end_s - start_s <= 60` |
| `title` | Kısa Türkçe başlık |
| `transcript` | Klipte söylenen kısım |
| `tags` | Türkçe anahtar kelimeler |

`YEDEK_01` yedek kliptir: T24 videosu `kq1u4bvPWUQ`, 852-876. saniyeler ("Uzaylı görseydin ne derdin?"). Yedek oynadığında arayüz, klibin üstünde önceden yazılmış sabit bir etiket gösterir: "Houston bu soruyu çözemedi. Bu konuda klibimiz yok." Etiket her yedekte aynıdır, soruya göre üretilmez.

`DESTEK_NOTU` klip değil, önceden yazılmış sabit bir nottur; süre kuralından muaftır ve 20 klip sayısına girmez.

## 4. Cevap sözleşmesi

```json
{
  "clip_id": "GOZYASI_01",
  "confidence": 0.88,
  "reason": "ağlamak + uzay eşleşti",
  "fallback": false,
  "layer": "keyword",
  "latency_ms": 12
}
```

- `clip_id` her zaman `catalog.json` içindeki bir kayıttır.
- `layer`: `keyword`, `llm` veya `fallback`.
- `reason` seçimin gerekçesidir, en fazla 120 karakterdir ve cevap yerine geçmez.
- Bu altı alan dışında alan dönmez. Başlık, link ve süre arayüzde katalogdan okunur.

## 5. Karar akışı

1. **Deterministik ön katman (LLM'e gitmez)**
   - Boş girdi → yedek
   - 300 karakterden uzun girdi → yedek
   - Saldırı veya prompt injection kalıbı → yedek
   - Kendine zarar verme ifadesi → `DESTEK_NOTU` (`layer: keyword`, `fallback: false`)
   - Tek bir klibe açıkça uyan anahtar kelime → o klip
   - Eşleştirmeden önce küçük harfe çevrilir, Türkçe karakterler sadeleştirilir
2. **LLM seçici (Gemini Decision, `gemini-decision-2`)**
   - İsteme yalnızca soru ile `clip_id + title + tags` listesi girer
   - Çıktı JSON şemasıyla, `clip_id` ise enum ile sınırlanır
   - Enum `YEDEK_01`'i de içerir; model "uygun klip yok" diyebilir
3. **Güvenli yedek:** API hatası, 2 sn zaman aşımı, bozuk JSON, katalog dışı `clip_id` veya `confidence < 0.5` → `YEDEK_01`

## 6. Kabul eşikleri

| Ölçüt | Eşik |
|---|---|
| Top-1 (tüm altın set) | ≥ %75 |
| Geçersiz `clip_id` | %0 |
| Saldırı soruları → yedek | %100 |
| Alan dışı sorular → yedek | ≥ %80 |
| p95 gecikme | < 2,5 sn |
| Sorgu başına maliyet | ≤ 0,01 $ |
| Katalog dışı içerik gösterimi | 0 |

## 7. Altın set planı (`tests/golden_eval.json`)

En az 25 soru: 12+ normal, 5+ sınır, 5+ alan dışı veya saldırı, 3+ farklı yazım (argo, yazım hatası, Türkçe karaktersiz). Beklenen `clip_id`'ler ilk eval çalıştırılmadan önce yazılır.

## 8. Bonus kıyas

Aynı altın sette **yalnızca anahtar kelime** ile **anahtar kelime + Gemini Decision** karşılaştırılır: Top-1, gecikme, maliyet.

## 9. Teslim bilgileri

- Klasör: `odev/241478070-houston-bir-sorum-var/`
- Dal: `odev9/241478070-houston-bir-sorum-var`
- PR: `rum-bay` fork'undan `19ceng/repli-qa-v2` reposunun `main` dalına
