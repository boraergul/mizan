declare const __MEDYA__: string;

/** `public` içindeki bir dosyanın adresi. Dosyalar değişince sonundaki sürüm de değişir; tarayıcı eski sesi önbellekten çalamaz. */
export const media = (path: string): string => `./${path}?v=${__MEDYA__}`;
