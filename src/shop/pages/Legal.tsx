import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { phoneDisplay } from '../../brand.ts'
import { useCatalog } from '../../data/hooks.tsx'

/**
 * Términos y condiciones y política de privacidad.
 * Los datos de contacto salen de Ajustes. El nombre y el documento de la dueña
 * van aquí: reemplazar los corchetes cuando lleguen los datos reales.
 */
const OWNER_NAME = '[NOMBRE COMPLETO DE LA DUEÑA]'
const OWNER_ID = '[CÉDULA O NIT]'
const UPDATED = '23 de diciembre de 2026'

function useContact() {
  const { settings } = useCatalog()
  return {
    store: settings.storeName || 'G&O Market',
    email: settings.email || '[CORREO DE CONTACTO]',
    whatsapp: settings.whatsapp ? phoneDisplay(settings.whatsapp) : '[CELULAR O WHATSAPP]',
    address: settings.address || '[DIRECCIÓN]',
  }
}

function LegalPage({ title, other, children }: { title: string; other: { to: string; label: string }; children: ReactNode }) {
  return (
    <div className="wrap page-pad narrow legal">
      <h1 className="display h-page">{title}</h1>
      <p className="legal-date">Última actualización: {UPDATED}</p>
      {children}
      <p className="legal-other">Lee también nuestra <Link to={other.to}>{other.label}</Link>.</p>
    </div>
  )
}

export function Terms() {
  const c = useContact()
  return (
    <LegalPage title="Términos y condiciones" other={{ to: '/privacidad', label: 'política de privacidad' }}>
      <h2>1. Quiénes somos</h2>
      <p>{c.store} es una tienda en línea de productos del mar, apanados, acompañantes y otros alimentos para el hogar, con entrega a domicilio en Medellín y su área metropolitana.</p>
      <p>La tienda es de {OWNER_NAME}, identificada con {OWNER_ID}, con domicilio en {c.address}.</p>
      <p>Contacto: {c.email} y WhatsApp {c.whatsapp}.</p>
      <p>Estos datos se publican según el artículo 50 de la Ley 1480 de 2011, Estatuto del Consumidor.</p>

      <h2>2. Aceptación</h2>
      <p>Al hacer un pedido en esta tienda aceptas estos términos. Si no estás de acuerdo con ellos, te pedimos no hacer pedidos. Para comprar debes ser mayor de edad.</p>

      <h2>3. Productos y precios</h2>
      <ul>
        <li>Los precios están en pesos colombianos e incluyen los impuestos que apliquen.</li>
        <li>El valor del domicilio depende de la zona de entrega y se muestra antes de pagar.</li>
        <li>Las fotos son de referencia. El peso puede variar un poco por tratarse de productos naturales, sin que cambie el precio publicado.</li>
        <li>La disponibilidad puede cambiar. Si después de tu compra un producto se agota, te avisamos y te ofrecemos cambiarlo por otro o devolverte su valor.</li>
        <li>Podemos cambiar precios y productos en cualquier momento. Esos cambios no afectan los pedidos ya confirmados.</li>
      </ul>

      <h2>4. Cómo comprar</h2>
      <ol>
        <li>Eliges tus productos y los agregas al carrito.</li>
        <li>Escribes tus datos, la dirección y la zona de entrega.</li>
        <li>Eliges cómo pagar.</li>
        <li>Al confirmar recibes un código de seguimiento con el que puedes ver cómo va tu pedido.</li>
      </ol>
      <p>El pedido queda confirmado cuando el pago es aprobado o, en pago contra entrega, cuando lo recibimos en la tienda.</p>

      <h2>5. Formas de pago</h2>
      <ul>
        <li><strong>Pago en línea con Wompi:</strong> tarjeta débito o crédito, PSE, Nequi o Bancolombia. Wompi es la plataforma de pagos de Bancolombia y procesa tu pago directamente. {c.store} no ve ni guarda los datos de tu tarjeta.</li>
        <li><strong>Pago contra entrega:</strong> pagas al recibir el pedido, en efectivo o transferencia.</li>
      </ul>

      <h2>6. Entregas</h2>
      <ul>
        <li>Entregamos en las zonas que aparecen al pagar, dentro de los horarios que publica la tienda.</li>
        <li>Los productos viajan refrigerados o congelados para conservar la cadena de frío.</li>
        <li>Debe haber una persona mayor de edad para recibir el pedido en la dirección indicada.</li>
        <li>Si no hay nadie para recibir o la dirección está equivocada, te contactamos para acordar una nueva entrega, que puede tener un costo adicional.</li>
        <li>Los tiempos de entrega son aproximados y pueden variar por clima, tráfico o volumen de pedidos.</li>
      </ul>

      <h2>7. Conservación de los productos</h2>
      <p>Al recibir tu pedido, guarda de inmediato en el congelador o la nevera los productos que lo necesiten. Una vez entregado el pedido, {c.store} no responde por daños causados por una mala conservación, como romper la cadena de frío o volver a congelar un producto ya descongelado.</p>

      <h2>8. Derecho de retracto</h2>
      <p>Nuestros productos son alimentos perecederos. Por eso, según el artículo 47 de la Ley 1480 de 2011, el derecho de retracto no aplica a estas compras. Esto no afecta tu garantía, que se explica en el punto siguiente.</p>

      <h2>9. Garantía, cambios y devoluciones</h2>
      <p>Si un producto llega en mal estado, incompleto o distinto a lo que pediste:</p>
      <ol>
        <li>Escríbenos por WhatsApp o por el chat de tu pedido el mismo día de la entrega.</li>
        <li>Envíanos una foto del producto y tu código de pedido.</li>
        <li>Revisamos el caso y te cambiamos el producto o te devolvemos su valor.</li>
      </ol>
      <p>Los reclamos que lleguen después del día de la entrega se revisan uno por uno, porque pasado ese tiempo no podemos verificar cómo se conservó el producto.</p>

      <h2>10. Reversión del pago</h2>
      <p>Si pagaste en línea, puedes pedir la reversión del pago según el artículo 51 de la Ley 1480 de 2011 cuando:</p>
      <ul>
        <li>fuiste víctima de fraude,</li>
        <li>la compra no fue hecha por ti,</li>
        <li>no recibiste el producto,</li>
        <li>el producto no corresponde a lo que pediste o llegó defectuoso.</li>
      </ul>
      <p>Debes pedirlo dentro de los 5 días hábiles siguientes a la fecha en que conociste el problema o recibiste el pedido. Escríbenos a {c.email} y avisa también al banco o la entidad con la que pagaste.</p>

      <h2>11. Cancelaciones</h2>
      <p>Puedes cancelar tu pedido escribiéndonos antes de que empecemos a prepararlo. Si ya lo pagaste en línea, te devolvemos el valor por el mismo medio de pago. Una vez el pedido está en preparación o en camino, no es posible cancelarlo.</p>

      <h2>12. Factura</h2>
      <p>Por cada compra recibes un comprobante. Si necesitas factura electrónica, márcalo al pagar y escribe los datos del documento. La factura llega al correo que indiques cuando se emita.</p>

      <h2>13. Uso de la tienda</h2>
      <p>No está permitido usar la tienda para hacer pedidos falsos, suplantar a otra persona o intentar alterar precios o el funcionamiento del sitio. Podemos cancelar los pedidos que incumplan estas reglas.</p>

      <h2>14. Propiedad intelectual</h2>
      <p>La marca {c.store}, el logo, los textos, las fotos y las recetas de esta tienda son de {c.store}. No se pueden copiar ni usar con fines comerciales sin autorización.</p>

      <h2>15. Cambios a estos términos</h2>
      <p>Podemos actualizar estos términos. La versión vigente es la publicada en esta página, con su fecha de actualización. Los cambios no afectan los pedidos hechos antes de publicarlos.</p>

      <h2>16. Ley aplicable y reclamos</h2>
      <p>Estos términos se rigen por las leyes de Colombia, en especial la Ley 1480 de 2011 y la Ley 527 de 1999 sobre comercio electrónico. Si tienes un reclamo, escríbenos primero a {c.email} o al WhatsApp {c.whatsapp}. También puedes acudir a la Superintendencia de Industria y Comercio.</p>
    </LegalPage>
  )
}

export function Privacy() {
  const c = useContact()
  return (
    <LegalPage title="Política de privacidad" other={{ to: '/terminos', label: 'términos y condiciones' }}>
      <p>Esta política de tratamiento de datos personales cumple la Ley 1581 de 2012 y el Decreto 1074 de 2015, que reúne lo que antes estaba en el Decreto 1377 de 2013.</p>

      <h2>1. Responsable del tratamiento</h2>
      <p>{OWNER_NAME}, identificada con {OWNER_ID}, con domicilio en {c.address}, dueña de la tienda {c.store}.</p>
      <p>Contacto para todo lo relacionado con tus datos: {c.email} y WhatsApp {c.whatsapp}.</p>

      <h2>2. Qué datos recogemos</h2>
      <p>Cuando haces un pedido:</p>
      <ul>
        <li>nombre,</li>
        <li>celular,</li>
        <li>correo electrónico,</li>
        <li>dirección de entrega, zona e indicaciones para llegar,</li>
        <li>los productos que compras, el valor y la forma de pago.</li>
      </ul>
      <p>Si pides factura electrónica, además el tipo y número de documento, el nombre o razón social y el correo para la factura.</p>
      <p>Si nos escribes por el chat de tu pedido o por WhatsApp, guardamos esos mensajes.</p>
      <p><strong>No recogemos datos de tu tarjeta.</strong> El pago en línea lo procesa Wompi directamente.</p>
      <p><strong>No recogemos datos sensibles</strong> ni datos de menores de edad.</p>

      <h2>3. Para qué usamos tus datos</h2>
      <ul>
        <li>Preparar, entregar y cobrar tu pedido.</li>
        <li>Avisarte cómo va tu pedido y enviarte tu comprobante por correo.</li>
        <li>Emitir tu factura electrónica cuando la pidas.</li>
        <li>Atender tus preguntas, reclamos y garantías.</li>
        <li>Cumplir obligaciones contables y tributarias.</li>
        <li>Prevenir fraudes en los pagos.</li>
      </ul>
      <p>No vendemos ni alquilamos tus datos. Si algún día queremos enviarte promociones, te pediremos una autorización aparte, y podrás retirarla cuando quieras.</p>

      <h2>4. Con quién compartimos tus datos</h2>
      <p>Solo con quienes necesitamos para que tu pedido funcione:</p>
      <ul>
        <li><strong>El domiciliario</strong> que lleva tu pedido recibe tu nombre, dirección, indicaciones, celular, los productos y el valor a cobrar si pagas contra entrega. Lo ve con un enlace que solo sirve para ese pedido.</li>
        <li><strong>Wompi</strong>, la plataforma de pagos de Bancolombia, para procesar tu pago en línea.</li>
        <li><strong>Proveedores de tecnología</strong> que guardan la información y hacen funcionar la tienda: Supabase para la base de datos, Vercel para el alojamiento del sitio y Resend para el envío de correos. Algunos tienen sus servidores fuera de Colombia, por lo que tus datos pueden guardarse en otros países. Estos proveedores solo pueden usar tus datos para prestarnos su servicio, con medidas de seguridad adecuadas.</li>
        <li><strong>Las autoridades</strong>, cuando una ley o una orden judicial lo exija.</li>
      </ul>

      <h2>5. Datos que se guardan en tu celular o computador</h2>
      <p>Para que la tienda funcione sin crear una cuenta, tu navegador guarda en tu propio dispositivo tu carrito, los códigos de tus pedidos para la sección Tus pedidos y tus favoritos. Esa información no sale de tu dispositivo y la puedes borrar cuando quieras borrando los datos del navegador.</p>
      <p>No usamos cookies de publicidad ni herramientas para seguirte en otras páginas.</p>

      <h2>6. Cuánto tiempo guardamos tus datos</h2>
      <p>Mientras sean necesarios para las finalidades de esta política y durante el tiempo que exijan las normas contables, tributarias y de protección al consumidor. Después los eliminamos.</p>

      <h2>7. Tus derechos</h2>
      <p>Como titular de tus datos puedes:</p>
      <ul>
        <li>conocer qué datos tuyos tenemos,</li>
        <li>actualizarlos y corregirlos,</li>
        <li>pedir una prueba de la autorización que nos diste,</li>
        <li>saber cómo los hemos usado,</li>
        <li>revocar la autorización o pedir que los borremos, cuando no haya una obligación legal de conservarlos,</li>
        <li>presentar quejas ante la Superintendencia de Industria y Comercio, después de haber hecho tu consulta o reclamo con nosotros.</li>
      </ul>
      <p>Consultar tus datos es gratis.</p>

      <h2>8. Cómo hacer una consulta o un reclamo</h2>
      <p>Escríbenos a {c.email} con:</p>
      <ul>
        <li>tu nombre y número de documento,</li>
        <li>lo que quieres consultar o reclamar,</li>
        <li>un correo o celular para responderte.</li>
      </ul>
      <p><strong>Consultas:</strong> respondemos en máximo 10 días hábiles. Si no alcanzamos, te avisamos el motivo y respondemos en máximo 5 días hábiles más.</p>
      <p><strong>Reclamos</strong> para corregir, actualizar o borrar datos, o revocar la autorización: respondemos en máximo 15 días hábiles. Si no alcanzamos, te avisamos el motivo y respondemos en máximo 8 días hábiles más.</p>

      <h2>9. Seguridad</h2>
      <p>Protegemos tus datos con conexiones cifradas, accesos con contraseña solo para la dueña de la tienda y reglas que impiden que otras personas vean pedidos ajenos. Ningún sistema es infalible, pero trabajamos para mantener tu información segura.</p>

      <h2>10. Autorización</h2>
      <p>Al marcar la casilla de aceptación en el pago y hacer tu pedido, autorizas de forma previa, expresa e informada el tratamiento de tus datos según esta política.</p>

      <h2>11. Cambios a esta política</h2>
      <p>Si cambiamos esta política, publicaremos la nueva versión en esta página con su fecha. Si el cambio afecta las finalidades para las que usamos tus datos, te pediremos una nueva autorización.</p>
    </LegalPage>
  )
}
