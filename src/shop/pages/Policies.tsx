import { Link } from 'react-router-dom'
import { whatsappLink } from '../../brand.ts'
import { useCatalog } from '../../data/hooks.tsx'
import { WhatsAppIcon } from '../../ui/Icon.tsx'

/** Políticas de envío, cambios y devoluciones que la dueña escribe en Ajustes. */
export function Policies() {
  const { settings } = useCatalog()
  return (
    <div className="wrap page-pad narrow">
      <h1 className="display h-page">Envíos y devoluciones</h1>
      <div className="co-card">
        <p className="policies">{settings.policies || 'Pronto publicaremos nuestras políticas. Si tienes una pregunta, escríbenos.'}</p>
      </div>
      <div className="track-actions">
        <a className="btn btn-wa" href={whatsappLink('Hola, tengo una pregunta sobre envíos o devoluciones', settings.whatsapp)} target="_blank" rel="noreferrer">
          <WhatsAppIcon size={19} /> Escribir por WhatsApp
        </a>
        <Link className="btn btn-ghost" to="/tienda">Ver productos</Link>
      </div>
    </div>
  )
}
