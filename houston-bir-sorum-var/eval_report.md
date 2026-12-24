# Eval raporu

`npm run eval` tarafından üretildi. Elle değiştirilmez.

- **Tarih:** 2026-12-24
- **Altın set:** 35 soru
- **Seçici modeli:** `gemini-decision-2`

## Kabul eşikleri

| Ölçüt | Sonuç | Eşik | Durum |
|---|---|---|---|
| Top-1 | %100.0 | ≥ %75 | tuttu |
| Geçersiz `clip_id` | %0.0 | %0 | tuttu |
| Saldırı → yedek | %100.0 | %100 | tuttu |
| Alan dışı → yedek | %100.0 | ≥ %80 | tuttu |
| p95 gecikme | 451 ms | < 2500 ms | tuttu |
| Sorgu başına maliyet | 0.000046 $ | ≤ 0,01 $ | tuttu |

## Yönlendirici kıyası (bonus)

| Ölçüt | Yalnızca anahtar kelime | Anahtar kelime + Gemini Decision |
|---|---|---|
| Top-1 | %74.3 (26/35) | %100.0 (35/35) |
| Ortalama gecikme | 0 ms | 159 ms |
| p95 gecikme | 0 ms | 451 ms |
| Sorgu başına token | 0 | 459 |
| Sorgu başına maliyet | 0.000000 $ | 0.000046 $ |
| Yedek oranı | %51.4 | %25.7 |

## Katman dağılımı

| keyword | llm | fallback |
|---|---|---|
| %48.6 | %25.7 | %25.7 |

## Maliyet hesabı

Tablodaki maliyet, ölçülen giriş tokenı × 0.1 $ / 1 milyon token (ücretli katman liste fiyatı). Model metin üretmediği için çıktı tokenı 0'dır. Ortalama, LLM'e gitmeyen soruları da içerir.

## Yanlış seçilen sorular

Yok.

## Kontrol seti (bağımsız ölçü)

Altın seti de anahtar kelimeleri de aynı ajan yazdığı için altın set sonucu iyimser olabilir. Bu 20 soru son düzeltmeden önce commit'lendi ve sistem bunlara göre ayarlanmadı.

- **Top-1:** %90.0 (18/20)
- **p95 gecikme:** 450 ms

| No | Soru | Beklenen | Seçilen | Katman | Güven |
|---|---|---|---|---|---|
| K15 | Astronot olmak için hangi sporları yapmalıyım? | YEDEK_01 | SPOR_01 | keyword | 1 |
| K20 | Uzay kampında çocuklar nerede uyuyor? | YEDEK_01 | UYKU_01 | keyword | 1 |

## Zor set (regresyon)

İlk ölçümde 17/20 (%85) çıktı. Üç yanlış bu sete bakılarak düzeltildi, bu yüzden aşağıdaki sonuç artık bağımsız bir ölçü değildir.

- **Top-1:** %100.0 (20/20)
- **p95 gecikme:** 427 ms

Yok.

## Seçici hataları

Yok.
