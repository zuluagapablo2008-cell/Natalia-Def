/**
 * Vista previa: tienda y panel en una sola página con un selector arriba.
 * Fuera de la vista previa no hay handler y los enlaces se comportan normal.
 */
export type PreviewView = 'tienda' | 'panel'

let handler: ((v: PreviewView) => void) | null = null

export const setPreviewHandler = (h: typeof handler) => { handler = h }
export const inPreview = () => handler !== null
export const previewGo = (v: PreviewView) => handler?.(v)
