/**
 * La tienda no deja hacer zoom. El viewport y touch-action lo bloquean en Android;
 * Safari en iPhone ignora user-scalable, así que ahí se frena el gesto de pellizcar.
 */
const stop = (e: Event) => e.preventDefault()
for (const name of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(name, stop, { passive: false })
