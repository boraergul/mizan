const KEY = 'kod-adi';

/** Tarayıcı depolamayı kapatmış olabilir; oyun o zaman kayıtsız sürer. */
export function readItem(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeItem(key: string, text: string): void {
  try {
    localStorage.setItem(key, text);
  } catch {
    // Kayıt yapılamadı; oyunun akışını bozmaz.
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Depolama kapalı; silinecek kayıt da yok.
  }
}

export const readSave = () => readItem(KEY);
export const writeSave = (text: string) => writeItem(KEY, text);
