/** Preferencias de este celular o computador, que no van a la base de datos. */
const SOUND_KEY = 'panel:sonido'

export function soundOn() {
  try { return localStorage.getItem(SOUND_KEY) !== '0' } catch { return true }
}

export function setSoundOn(on: boolean) {
  try { localStorage.setItem(SOUND_KEY, on ? '1' : '0') } catch { /* sin almacenamiento */ }
}
