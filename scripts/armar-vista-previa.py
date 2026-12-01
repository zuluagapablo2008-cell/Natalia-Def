"""Arma un solo archivo HTML con la vista previa, con el CSS y el JS adentro.

Uso: npm run build:preview && python3 scripts/armar-vista-previa.py SALIDA.html
"""
import glob
import sys

css = open(glob.glob('dist-preview/assets/*.css')[0], encoding='utf-8').read()
js = open(glob.glob('dist-preview/assets/*.js')[0], encoding='utf-8').read()
# Un "</script" dentro del código cerraría la etiqueta antes de tiempo.
js = js.replace('</script', '<\\/script')
# Algunas librerías traen el carácter U+FFFD literal. Se escribe como escape para que no se confunda con un error.
js = js.replace('\ufffd', '\\ufffd')
css = css.replace('</style', '<\\/style')

page = f'''<title>Tienda Marea</title>
<meta name="description" content="Vista previa de la tienda online y su panel de administración">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Manrope:wght@400;500;600;700;800&display=swap">
<style>{css}</style>
<div id="root"></div>
<script type="module">{js}</script>
'''
open(sys.argv[1], 'w', encoding='utf-8').write(page)
print(f'{sys.argv[1]}: {len(page) // 1024} KB')
