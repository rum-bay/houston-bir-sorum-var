const HARFLER = { ı: 'i', ş: 's', ğ: 'g', ü: 'u', ö: 'o', ç: 'c', â: 'a', î: 'i', û: 'u' };

/** Küçük harfe çevirir, Türkçe karakterleri ve noktalamayı sadeleştirir. */
export function sadelestir(metin) {
  return metin
    .toLocaleLowerCase('tr')
    .replace(/[ışğüöçâîû]/g, (h) => HARFLER[h])
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Kök, sade metinde bir kelimenin başında geçiyor mu? */
export function kokGeciyor(sadeMetin, kok) {
  return ` ${sadeMetin}`.includes(` ${kok}`);
}
