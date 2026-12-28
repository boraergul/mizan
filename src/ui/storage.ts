const KEY = 'kod-adi';

/** Tarayıcı depolamayı kapatmış olabilir; oyun o zaman kayıtsız sürer. */
export function readSave(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function writeSave(text: string): void {
  try {
    localStorage.setItem(KEY, text);
  } catch {
    // Kayıt yapılamadı; oyunun akışını bozmaz.
  }
}
