/**
 * Recetas de la tienda. Cada una usa productos de G&O Market, enlazados por su id
 * de src/domain/catalogoReal.ts, más ingredientes de la casa. La parte explicativa
 * de cada una está en recipeExtras.ts.
 */

import { RECIPE_EXTRAS, type RecipeExtra } from './recipeExtras.ts'

export type RecipeTag = 'Mariscos' | 'Pescados' | 'Bowls y ensaladas' | 'Para picar'

export const RECIPE_TAGS: RecipeTag[] = ['Mariscos', 'Pescados', 'Bowls y ensaladas', 'Para picar']

export interface RecipeProduct {
  /** Id del producto en la tienda. */
  id: string
  /** Nombre como sale en la receta, por si el producto todavía no está en la tienda. */
  name: string
  amount: string
  /** Opcional: no se agrega con "Agregar todo". */
  optional?: boolean
}

interface RecipeBase {
  slug: string
  title: string
  summary: string
  tag: RecipeTag
  minutes: number
  servings: number
  level: 'Fácil' | 'Media'
  products: RecipeProduct[]
  ingredients: string[]
  steps: string[]
  tip?: string
}

const CRUDO = 'Si vas a comerlo crudo, pregunta en la tienda si el lote es apto para consumo crudo y mantenlo siempre en frío. Si prefieres no arriesgar, sella los cubos 30 segundos en una sartén muy caliente antes de servir.'

export type Recipe = RecipeBase & RecipeExtra

const BASE: RecipeBase[] = [
  {
    slug: 'ceviche-de-camaron',
    title: 'Ceviche de camarón',
    summary: 'El clásico colombiano: camarón jugoso, limón, salsa de tomate y cilantro. Fresco y listo en media hora.',
    tag: 'Mariscos', minutes: 30, servings: 4, level: 'Fácil',
    products: [{ id: 'camaron-mediano', name: 'Camarón mediano crudo', amount: '500 gramos' }],
    ingredients: [
      '1 cebolla morada', '2 tomates maduros', '1 manojo de cilantro', 'Jugo de 6 limones',
      '4 cucharadas de salsa de tomate', '1 cucharada de mayonesa, opcional', 'Salsa picante al gusto',
      'Sal y pimienta', 'Galletas de soda o patacones para acompañar',
    ],
    steps: [
      'Descongela el camarón en la nevera desde la noche anterior. Si tienes afán, ponlo en una bolsa bien cerrada bajo el chorro de agua fría por 15 minutos.',
      'Pon a hervir agua con sal y una rodaja de limón. Echa los camarones y cocínalos solo 1 a 2 minutos, hasta que se pongan rosados y se curven.',
      'Pásalos enseguida a un recipiente con agua y hielo. Así paran de cocinarse y quedan tiernos.',
      'Corta la cebolla morada en plumas muy delgadas y déjala 5 minutos en agua con sal para quitarle lo picante. Escúrrela.',
      'Pica el tomate sin semillas en cubos pequeños y el cilantro bien fino.',
      'En un recipiente mezcla el jugo de limón, la salsa de tomate, la mayonesa, unas gotas de salsa picante, sal y pimienta.',
      'Agrega los camarones escurridos, la cebolla, el tomate y el cilantro. Revuelve y lleva a la nevera mínimo 20 minutos.',
      'Sirve bien frío con galletas de soda, patacones o tajadas de aguacate.',
    ],
    tip: 'No cocines el camarón más de 2 minutos: pasado de tiempo queda duro y seco.',
  },
  {
    slug: 'camarones-al-ajillo',
    title: 'Camarones al ajillo',
    summary: 'Camarón grande dorado en aceite de oliva con ajo y un toque de ají. Para mojar pan hasta el final.',
    tag: 'Mariscos', minutes: 20, servings: 4, level: 'Fácil',
    products: [{ id: 'camaron-grande', name: 'Camarón grande crudo', amount: '500 gramos' }],
    ingredients: [
      '8 dientes de ajo', 'Media taza de aceite de oliva', '2 chiles secos enteros o una pizca de ají en hojuelas',
      '1 cucharada de perejil o cilantro picado', 'Jugo de medio limón y limones para servir', 'Sal', 'Pan baguette para acompañar',
    ],
    steps: [
      'Descongela el camarón en la nevera. Antes de cocinarlo, sécalo muy bien con toallas de papel.',
      'Corta el ajo en láminas delgadas.',
      'En una sartén o cazuela de barro calienta el aceite a fuego medio bajo con el ajo y el ají. Déjalos 2 a 3 minutos, hasta que el ajo esté apenas dorado. Si se quema, se amarga.',
      'Sube el fuego a medio alto y agrega los camarones en una sola capa. Cocínalos 1 a 2 minutos por cada lado, hasta que estén rosados.',
      'Apaga el fuego, sala, rocía el limón y espolvorea el perejil.',
      'Sirve en la misma sartén, bien caliente, con pan para mojar en el aceite.',
    ],
    tip: 'No amontones los camarones en la sartén: sueltan agua y se cocinan en vez de dorarse. Si son muchos, hazlos en dos tandas.',
  },
  {
    slug: 'arroz-con-camarones',
    title: 'Arroz con camarones',
    summary: 'Arroz amarillo bien sazonado, con sofrito y camarón, al estilo de la costa. Un plato completo para la familia.',
    tag: 'Mariscos', minutes: 45, servings: 4, level: 'Media',
    products: [{ id: 'camaron-mediano', name: 'Camarón mediano crudo', amount: '500 gramos' }],
    ingredients: [
      '2 tazas de arroz', '4 tazas de caldo o agua caliente', '1 cebolla cabezona', '1 pimentón rojo', 'Media taza de arvejas',
      '3 dientes de ajo', '2 tomates', '1 tallo de cebolla larga', '1 cucharadita de color o achiote',
      '2 cucharadas de salsa negra o salsa de soya, opcional', 'Cilantro picado', 'Aceite, sal y pimienta',
      'Limón, aguacate y patacones para acompañar',
    ],
    steps: [
      'Descongela y seca el camarón. Saltéalo 1 minuto en una olla con un poco de aceite, solo hasta que cambie de color, y sácalo a un plato.',
      'En la misma olla sofríe la cebolla, el pimentón, la cebolla larga y el ajo picados durante 5 minutos a fuego medio.',
      'Agrega el tomate picado y el color. Cocina 3 minutos más.',
      'Echa el arroz y revuélvelo 2 minutos con el sofrito para que se impregne.',
      'Agrega el caldo caliente y sal al gusto. Deja hervir a fuego medio sin tapar.',
      'Cuando ya no se vea agua por encima del arroz, baja el fuego al mínimo, tapa y deja 15 minutos sin destapar.',
      'Destapa, agrega los camarones, la salsa negra y el cilantro. Revuelve suave con un tenedor, tapa otra vez y deja 5 minutos.',
      'Sirve con limón, aguacate y patacones.',
    ],
    tip: 'Los camarones entran al final para que no se pasen de cocción mientras el arroz se seca.',
  },
  {
    slug: 'langostinos-mantequilla-ajo',
    title: 'Langostinos en mantequilla de ajo y limón',
    summary: 'Langostinos sellados a fuego alto y bañados en mantequilla con ajo. Se ven de restaurante y salen en 15 minutos.',
    tag: 'Mariscos', minutes: 15, servings: 3, level: 'Fácil',
    products: [{ id: 'langostino-16-20', name: 'Langostino 16/20 crudo', amount: '500 gramos' }],
    ingredients: [
      '4 cucharadas de mantequilla', '5 dientes de ajo picados', 'Ralladura y jugo de 1 limón',
      '1 cucharada de perejil picado', 'Una pizca de paprika', 'Ají en hojuelas al gusto, opcional', '1 cucharada de aceite', 'Sal y pimienta',
    ],
    steps: [
      'Descongela los langostinos en la nevera. Puedes dejarles la cáscara para más sabor, o pelarlos dejando la colita.',
      'Con un cuchillo pequeño haz un corte por el lomo y retira la vena oscura. Sécalos muy bien.',
      'Sazónalos con sal, pimienta y paprika.',
      'Calienta una sartén con el aceite a fuego alto. Pon los langostinos y cocínalos 2 minutos por cada lado, hasta que estén rosados y firmes.',
      'Baja el fuego, agrega la mantequilla y el ajo, y báñalos con una cuchara durante 1 minuto.',
      'Apaga, agrega la ralladura, el jugo de limón y el perejil. Sirve con arroz blanco o una ensalada verde.',
    ],
  },
  {
    slug: 'pasta-camarones-cremosa',
    title: 'Pasta con camarones en salsa cremosa',
    summary: 'Pasta larga con camarón, tomate cherry y una salsa cremosa de parmesano. Rápida para un almuerzo especial.',
    tag: 'Mariscos', minutes: 25, servings: 4, level: 'Fácil',
    products: [{ id: 'camaron-grande', name: 'Camarón grande crudo', amount: '400 gramos' }],
    ingredients: [
      '400 gramos de pasta corta tipo penne o pasta larga', '1 caja de crema de leche de 200 mililitros', '4 dientes de ajo',
      'Media cebolla', '1 taza de tomates cherry', '60 gramos de queso parmesano rallado',
      '2 cucharadas de mantequilla', 'Perejil o albahaca', 'Ají en hojuelas al gusto, opcional', 'Sal y pimienta',
    ],
    steps: [
      'Cocina la pasta en abundante agua con sal según el paquete. Antes de escurrir, guarda una taza del agua de la cocción.',
      'Mientras tanto, seca los camarones descongelados y saltéalos en la mantequilla a fuego medio alto 1 a 2 minutos por lado. Sácalos a un plato.',
      'En la misma sartén sofríe la cebolla y el ajo picados 3 minutos. Agrega los tomates cherry partidos y cocina 3 minutos más.',
      'Agrega la crema de leche y el parmesano. Deja que hierva suave 2 minutos y sazona.',
      'Echa la pasta y los camarones a la salsa. Si queda muy espesa, agrega poco a poco el agua de la cocción.',
      'Termina con albahaca fresca y más parmesano.',
    ],
  },
  {
    slug: 'cazuela-de-mariscos',
    title: 'Cazuela de mariscos',
    summary: 'Cremosa, con leche de coco y mariscos variados. El plato de fin de semana que nunca falla.',
    tag: 'Mariscos', minutes: 45, servings: 4, level: 'Media',
    products: [
      { id: 'camaron-mediano', name: 'Camarón mediano crudo', amount: '300 gramos' },
      { id: 'calamar-anillos-crudos', name: 'Anillos de calamar', amount: 'Media libra' },
      { id: 'basa-filete', name: 'Filete de basa', amount: '300 gramos' },
      { id: 'langostino-16-20', name: 'Langostino 16/20 crudo', amount: '8 unidades', optional: true },
    ],
    ingredients: [
      '1 cebolla cabezona', '1 pimentón rojo', '3 dientes de ajo', '2 tomates maduros',
      '1 lata de leche de coco de 400 mililitros', '1 caja de crema de leche de 200 mililitros',
      '2 tazas de caldo de pescado o agua', 'Media taza de vino blanco, opcional',
      '1 cucharadita de color o achiote', '1 cucharada de mantequilla', 'Almejas, mejillones o pulpo, opcional', 'Cilantro o perejil picado', 'Sal y pimienta',
      'Arroz blanco y patacones para acompañar',
    ],
    steps: [
      'Descongela todos los productos en la nevera. Corta la basa en trozos grandes y sazónala con sal y pimienta.',
      'En una olla con la mantequilla sofríe la cebolla, el pimentón y el ajo picados durante 5 minutos.',
      'Agrega el tomate picado y el color, y cocina 3 minutos más. Si usas vino, échalo y deja 2 minutos.',
      'Agrega el caldo y la leche de coco. Deja hervir suave 10 minutos. Si la quieres más espesa, licúa la mitad y devuélvela a la olla.',
      'Agrega la basa y cocina 4 minutos. Luego el calamar y los langostinos, 2 minutos. Por último el camarón, 2 minutos más.',
      'Baja el fuego, agrega la crema de leche y el cilantro, y sazona. No la dejes hervir fuerte después de la crema.',
      'Sirve bien caliente con arroz blanco y patacones.',
    ],
    tip: 'Los mariscos van al final y en orden, del que más tarda al que menos. Así ninguno queda duro.',
  },
  {
    slug: 'salmon-al-horno-limon',
    title: 'Salmón al horno con limón y hierbas',
    summary: 'Porciones de salmón jugosas con ajo, limón y miel. Se hace en la misma bandeja con las verduras.',
    tag: 'Pescados', minutes: 25, servings: 4, level: 'Fácil',
    products: [{ id: 'salmon-porcionado', name: 'Salmón porcionado', amount: '4 porciones, unos 800 gramos' }],
    ingredients: [
      '2 limones', '3 dientes de ajo', '3 cucharadas de aceite de oliva', '1 cucharadita de miel',
      '1 cucharadita de eneldo o tomillo seco', 'Perejil fresco picado', 'Sal y pimienta', 'Espárragos o papas criollas para acompañar',
    ],
    steps: [
      'Descongela el salmón en la nevera desde la noche anterior y precalienta el horno a 200 grados.',
      'Mezcla el aceite, el ajo rallado, el jugo de un limón, la miel, las hierbas, sal y pimienta.',
      'Seca las porciones y ponlas en una bandeja con la piel hacia abajo. Báñalas con la mezcla y pon encima rodajas del otro limón.',
      'Acomoda alrededor los espárragos o las papas criollas partidas, con un poco de aceite y sal. Las papas van 15 minutos antes al horno porque tardan más.',
      'Hornea el salmón 12 a 15 minutos, hasta que se separe fácil con un tenedor y el centro quede rosado claro.',
      'Sirve enseguida con el jugo que queda en la bandeja.',
    ],
    tip: 'El salmón sigue cocinándose unos minutos fuera del horno. Sácalo apenas se desmenuce para que no se seque.',
  },
  {
    slug: 'salmon-teriyaki',
    title: 'Salmón teriyaki',
    summary: 'Salmón dorado a la sartén y glaseado con una salsa teriyaki casera, brillante y dulce. Con arroz blanco es perfecto.',
    tag: 'Pescados', minutes: 20, servings: 4, level: 'Fácil',
    products: [{ id: 'salmon-porcionado', name: 'Salmón porcionado', amount: '4 porciones, unos 800 gramos' }],
    ingredients: [
      'Media taza de salsa de soya', '3 cucharadas de azúcar morena o miel', '2 cucharadas de jugo de naranja o vinagre de arroz',
      '1 cucharadita de jengibre rallado', '2 dientes de ajo rallados', '1 cucharadita de fécula de maíz disuelta en 2 cucharadas de agua',
      'Ajonjolí y cebollín para decorar', 'Aceite', 'Arroz blanco y brócoli al vapor para acompañar',
    ],
    steps: [
      'Mezcla la soya, el azúcar, el jugo de naranja, el jengibre y el ajo. Esa es la salsa.',
      'Seca bien el salmón descongelado. Calienta una sartén con un poco de aceite a fuego medio alto.',
      'Pon el salmón con la piel hacia abajo y cocina 4 minutos sin moverlo. Voltéalo y cocina 2 a 3 minutos más.',
      'Baja el fuego y agrega la salsa. Deja que reduzca 2 minutos mientras bañas el salmón con una cuchara.',
      'Agrega la fécula disuelta y revuelve hasta que la salsa espese y brille.',
      'Sirve sobre arroz blanco con ajonjolí y cebollín picado por encima.',
    ],
  },
  {
    slug: 'atun-sellado-ajonjoli',
    title: 'Atún sellado en costra de ajonjolí',
    summary: 'Atún dorado por fuera y rosado por dentro, cortado en lonchas con una salsa cítrica de soya.',
    tag: 'Pescados', minutes: 15, servings: 2, level: 'Media',
    products: [{ id: 'atun-steak', name: 'Atún steak', amount: '1 libra' }],
    ingredients: [
      '4 cucharadas de ajonjolí blanco y negro', '2 cucharadas de salsa de soya', 'Jugo de 1 limón',
      '1 cucharadita de aceite de ajonjolí', '1 cucharadita de jengibre rallado', 'Aceite', 'Sal y pimienta',
      'Perejil fresco', 'Coles de Bruselas salteadas, hojas verdes o aguacate para acompañar',
    ],
    steps: [
      'Descongela el atún en la nevera y sécalo muy bien con toallas de papel.',
      'Sazónalo con sal y pimienta y pincélalo con un poco de soya.',
      'Pasa el atún por el ajonjolí, presionando para que se pegue por todos los lados.',
      'Calienta una sartén con aceite a fuego alto, hasta que casi humee. Sella el atún 45 a 60 segundos por cada lado para que quede rosado por dentro. Si lo prefieres bien cocido, déjalo 2 minutos por lado.',
      'Déjalo reposar 2 minutos y córtalo en lonchas delgadas con un cuchillo bien afilado.',
      'Mezcla el resto de la soya con el limón, el aceite de ajonjolí y el jengibre. Sirve el atún sobre las hojas verdes con la salsa aparte.',
    ],
    tip: 'Para el centro rosado, pregunta en la tienda si el lote es apto para consumo poco cocido.',
  },
  {
    slug: 'tilapia-al-limon-y-ajo',
    title: 'Tilapia al limón y ajo',
    summary: 'Filetes dorados en mantequilla con una salsa rápida de ajo y limón. El almuerzo de entre semana resuelto.',
    tag: 'Pescados', minutes: 20, servings: 4, level: 'Fácil',
    products: [{ id: 'tilapia-filete-5-7', name: 'Filete de tilapia 5/7', amount: '800 gramos' }],
    ingredients: [
      '4 dientes de ajo', '2 limones', '3 cucharadas de mantequilla', '1 cucharada de aceite',
      '3 cucharadas de harina de trigo, opcional', '1 cucharada de perejil picado', 'Media cebolla y 1 calabacín en cubos para la salsa, opcional', 'Sal, pimienta y una pizca de comino',
      'Arroz con coco y ensalada para acompañar',
    ],
    steps: [
      'Descongela los filetes y sécalos muy bien. Sazónalos con sal, pimienta, comino y un poco de ajo rallado.',
      'Si quieres que doren más, pásalos por harina y sacude el exceso.',
      'Calienta el aceite y una cucharada de mantequilla en una sartén a fuego medio alto. Cocina los filetes 3 minutos por lado, sin moverlos, hasta que estén dorados.',
      'Sácalos al plato. En la misma sartén derrite el resto de la mantequilla con el ajo picado durante 1 minuto.',
      'Agrega el jugo de los limones y el perejil, revuelve y baña los filetes con la salsa.',
      'Sirve con arroz con coco y ensalada.',
    ],
  },
  {
    slug: 'basa-en-salsa-de-coco',
    title: 'Basa en salsa de coco',
    summary: 'Filete de basa cocinado suave en una salsa de coco con sofrito, inspirada en la cocina del Pacífico.',
    tag: 'Pescados', minutes: 35, servings: 4, level: 'Media',
    products: [{ id: 'basa-filete', name: 'Filete de basa', amount: '800 gramos' }],
    ingredients: [
      '1 lata de leche de coco de 400 mililitros', '1 cebolla cabezona', '1 pimentón rojo y 1 verde', '2 tomates',
      '3 dientes de ajo', '1 cucharadita de color o achiote', 'Jugo de 1 limón', 'Cilantro picado',
      'Aceite, sal y pimienta', 'Arroz blanco y patacones para acompañar',
    ],
    steps: [
      'Descongela la basa, córtala en trozos grandes y sazónala con sal, pimienta y el limón.',
      'En una sartén honda con aceite sofríe la cebolla, el pimentón y el ajo picados 5 minutos.',
      'Agrega el tomate picado y el color, y cocina 3 minutos más.',
      'Echa la leche de coco y deja hervir suave 5 minutos para que espese un poco. Prueba la sal.',
      'Acomoda los trozos de basa en la salsa, tapa y cocina a fuego bajo 8 a 10 minutos. Mueve la sartén en vez de revolver, para que el pescado no se desbarate.',
      'Termina con cilantro y sirve con arroz blanco y patacones.',
    ],
  },
  {
    slug: 'trucha-con-almendras',
    title: 'Trucha mariposa con almendras',
    summary: 'Trucha dorada con mantequilla, ajo y almendras tostadas. Un clásico que se sirve entero en la mesa.',
    tag: 'Pescados', minutes: 25, servings: 4, level: 'Fácil',
    products: [{ id: 'trucha-mariposa', name: 'Trucha mariposa', amount: '4 truchas, cerca de 1 kilo' }],
    ingredients: [
      'Media taza de almendras fileteadas', '4 cucharadas de mantequilla', '3 dientes de ajo picados',
      '2 limones', '2 cucharadas de harina de trigo', 'Perejil picado y tomillo fresco', 'Sal y pimienta',
      'Papas al vapor y ensalada para acompañar',
    ],
    steps: [
      'Descongela las truchas en la nevera y sécalas muy bien. Sazónalas por dentro y por fuera con sal, pimienta y limón.',
      'Pásalas por harina por el lado de la carne y sacude el exceso.',
      'En una sartén grande derrite 2 cucharadas de mantequilla a fuego medio. Pon las truchas con la carne hacia abajo y cocina 3 a 4 minutos. Voltéalas y cocina 3 minutos más por el lado de la piel.',
      'Sácalas a la bandeja de servir. En la misma sartén derrite el resto de la mantequilla y dora el ajo y las almendras 2 minutos, moviendo para que no se quemen.',
      'Agrega el jugo de un limón y el perejil, y vierte todo sobre las truchas.',
      'Sirve con papas al vapor y ensalada.',
    ],
    tip: 'En horno: 200 grados durante 15 minutos, con la mantequilla de ajo por encima. Las almendras se doran aparte y se agregan al final.',
  },
  {
    slug: 'sudado-de-pescado',
    title: 'Sudado de pescado',
    summary: 'El sudado de la casa: pescado cocinado tapado sobre papas, en un hogao bien sazonado.',
    tag: 'Pescados', minutes: 40, servings: 4, level: 'Fácil',
    products: [{ id: 'tilapia-filete-5-7', name: 'Filete de tilapia 5/7', amount: '800 gramos' }],
    ingredients: [
      '4 papas medianas', '3 tomates maduros', '1 cebolla cabezona', '2 tallos de cebolla larga',
      '1 pimentón', '3 dientes de ajo', '1 cucharadita de comino', '1 cucharadita de color o achiote',
      '1 taza de agua', 'Jugo de 1 limón', 'Cilantro', 'Aceite, sal y pimienta', 'Arroz blanco y aguacate para acompañar',
    ],
    steps: [
      'Descongela los filetes y sazónalos con limón, sal, pimienta y un poco de ajo.',
      'En una olla ancha haz el hogao: sofríe en aceite las cebollas, el pimentón y el ajo picados durante 5 minutos. Agrega el tomate, el comino y el color, y cocina 8 minutos a fuego medio.',
      'Pela las papas, córtalas en rodajas gruesas y acomódalas en el fondo de la olla con el hogao y el agua. Tapa y cocina 12 minutos, hasta que estén casi blandas.',
      'Pon los filetes encima de las papas y báñalos con un poco del hogao.',
      'Tapa y cocina a fuego bajo 10 minutos más, sin revolver.',
      'Termina con cilantro y sirve con arroz blanco y aguacate.',
    ],
    tip: 'También queda muy bien con filete de basa.',
  },
  {
    slug: 'poke-de-salmon',
    title: 'Poke bowl de salmón',
    summary: 'Bowl hawaiano de arroz, salmón marinado en soya y verduras frescas. Colorido, liviano y muy fácil de armar.',
    tag: 'Bowls y ensaladas', minutes: 30, servings: 2, level: 'Fácil',
    products: [{ id: 'salmon-cubos', name: 'Cubos de salmón', amount: '300 gramos' }],
    ingredients: [
      '1 taza de arroz para sushi o arroz blanco', '2 cucharadas de vinagre de arroz', '1 aguacate', '1 pepino',
      '1 zanahoria', '1 mango, opcional', 'Rábanos, repollo morado y edamame, opcional', 'Alga nori en tiras, opcional', '3 cucharadas de salsa de soya', '1 cucharadita de aceite de ajonjolí',
      'Ajonjolí y cebollín', '2 cucharadas de mayonesa con sriracha, opcional',
    ],
    steps: [
      'Cocina el arroz. Cuando esté listo, mézclalo con el vinagre y déjalo enfriar.',
      'Descongela los cubos de salmón en la nevera.',
      'Mezcla los cubos con la soya, el aceite de ajonjolí y el cebollín. Déjalos marinar 10 minutos en la nevera.',
      'Corta el aguacate, el pepino y el mango en cubos, y la zanahoria en tiras delgadas.',
      'Arma el bowl: el arroz de base y encima el salmón y cada verdura en su grupo.',
      'Termina con ajonjolí y un hilo de mayonesa con sriracha.',
    ],
    tip: CRUDO,
  },
  {
    slug: 'bowl-de-atun-picante',
    title: 'Bowl de atún picante',
    summary: 'Cubos de atún en una salsa picante de mayonesa y sriracha, sobre arroz con verduras crocantes.',
    tag: 'Bowls y ensaladas', minutes: 30, servings: 2, level: 'Fácil',
    products: [{ id: 'atun-cubos', name: 'Cubos de lomo de atún', amount: '300 gramos' }],
    ingredients: [
      '1 taza de arroz para sushi o arroz blanco', '2 cucharadas de vinagre de arroz', '3 cucharadas de mayonesa',
      '1 a 2 cucharaditas de sriracha', '2 cucharadas de salsa de soya', '1 cucharadita de aceite de ajonjolí',
      '1 aguacate', '1 pepino', '1 zanahoria rallada', 'Edamame, opcional', 'Medio repollo morado pequeño', 'Maíz tierno', 'Ajonjolí y cebollín',
    ],
    steps: [
      'Cocina el arroz, mézclalo con el vinagre y déjalo enfriar.',
      'Descongela el atún en la nevera.',
      'Mezcla la mayonesa, la sriracha, la soya y el aceite de ajonjolí. Agrega el atún y revuelve con cuidado.',
      'Corta el aguacate y el pepino en cubos y el repollo en tiras muy finas.',
      'Sirve el arroz, encima el atún picante y alrededor las verduras y el maíz.',
      'Termina con ajonjolí y cebollín.',
    ],
    tip: CRUDO,
  },
  {
    slug: 'ensalada-de-surimi',
    title: 'Ensalada kani de surimi',
    summary: 'La ensalada cremosa de los restaurantes de sushi, con surimi deshilachado, pepino y mango.',
    tag: 'Bowls y ensaladas', minutes: 15, servings: 4, level: 'Fácil',
    products: [{ id: 'palmito-surimi', name: 'Palmito de surimi', amount: '1 libra' }],
    ingredients: [
      '1 pepino', '1 mango maduro pero firme', '1 zanahoria', 'Media taza de mayonesa',
      '1 cucharadita de sriracha', 'Jugo de medio limón', '1 cucharadita de salsa de soya', 'Ajonjolí blanco y negro', 'Cebollín picado',
    ],
    steps: [
      'Descongela el surimi en la nevera. Ya viene cocido, no hay que cocinarlo.',
      'Deshilacha cada palito a lo largo con los dedos, en hebras delgadas.',
      'Corta el pepino, el mango y la zanahoria en tiras finas.',
      'Mezcla la mayonesa, la sriracha, el limón y la soya.',
      'Revuelve el surimi y las verduras con la salsa.',
      'Sirve frío con ajonjolí y cebollín. Queda muy bien sobre hojas de lechuga o galletas de arroz.',
    ],
  },
  {
    slug: 'calamares-a-la-romana',
    title: 'Calamares a la romana',
    summary: 'Anillos de calamar en un rebozado liviano y crocante, con limón y alioli. La entrada que todos piden.',
    tag: 'Para picar', minutes: 25, servings: 4, level: 'Media',
    products: [{ id: 'calamar-anillos-crudos', name: 'Anillos de calamar', amount: '1 libra' }],
    ingredients: [
      '1 taza de harina de trigo, y un poco más para enharinar', 'Media cucharadita de polvo de hornear', '1 huevo',
      'Tres cuartos de taza de agua con gas o cerveza bien fría', 'Aceite para freír', 'Sal', 'Limones', 'Perejil fresco picado',
      'Mayonesa con ajo para acompañar',
    ],
    steps: [
      'Descongela el calamar en la nevera y sécalo muy bien con toallas de papel. Este paso es clave para que el rebozado se pegue.',
      'Mezcla la harina, el polvo de hornear y una pizca de sal. Agrega el huevo y el agua con gas fría, y bate hasta tener una masa como crema espesa.',
      'Calienta abundante aceite a 180 grados. Si no tienes termómetro, echa una gota de masa: debe subir enseguida y burbujear.',
      'Pasa los anillos por harina seca, sacude el exceso y luego mételos en la masa.',
      'Fríelos pocos a la vez durante 2 minutos, hasta que estén dorados. Sácalos a papel absorbente y sala enseguida.',
      'Sirve calientes con limón y mayonesa con ajo.',
    ],
    tip: 'No los dejes más de 2 a 3 minutos en el aceite: el calamar se pone duro si se pasa.',
  },
  {
    slug: 'gyozas-doradas',
    title: 'Gyozas doradas a la sartén',
    summary: 'Doradas por debajo y suaves por encima, con una salsa para mojar de soya y vinagre. Directo del congelador.',
    tag: 'Para picar', minutes: 15, servings: 3, level: 'Fácil',
    products: [
      { id: 'gyozas-cerdo', name: 'Gyozas de cerdo', amount: '1 libra' },
      { id: 'gyozas-camaron', name: 'Gyozas de camarón', amount: '1 libra, o en vez de las de cerdo', optional: true },
    ],
    ingredients: [
      '2 cucharadas de aceite', 'Media taza de agua', '3 cucharadas de salsa de soya', '1 cucharada de vinagre de arroz',
      '1 cucharadita de aceite de ajonjolí', 'Ají en hojuelas al gusto', 'Cebollín picado', 'Ajonjolí y cilantro para decorar',
    ],
    steps: [
      'No las descongeles: las gyozas se cocinan congeladas.',
      'Calienta el aceite en una sartén antiadherente con tapa a fuego medio alto. Acomoda las gyozas con la base plana hacia abajo.',
      'Déjalas 2 a 3 minutos sin moverlas, hasta que la base esté dorada.',
      'Echa el agua con cuidado porque salpica, tapa enseguida y baja a fuego medio. Cocina 6 a 7 minutos, hasta que el agua se evapore.',
      'Destapa y deja 1 a 2 minutos más para que la base vuelva a quedar crocante.',
      'Mezcla la soya, el vinagre, el aceite de ajonjolí y el ají. Sirve las gyozas con la parte dorada hacia arriba, con cebollín y la salsa aparte.',
    ],
  },
  {
    slug: 'tacos-de-pescado',
    title: 'Tacos de pescado crocante',
    summary: 'Deditos de tilapia apanados en tortilla, con repollo, cebolla encurtida y salsa cremosa de chipotle.',
    tag: 'Para picar', minutes: 25, servings: 4, level: 'Fácil',
    products: [{ id: 'deditos-tilapia-apanados', name: 'Deditos de tilapia apanados finas hierbas', amount: '1 libra' }],
    ingredients: [
      '8 tortillas de maíz o de trigo', 'Un cuarto de repollo morado y uno de repollo blanco', '1 zanahoria rallada', '1 cebolla morada', '1 aguacate',
      'Cilantro', '3 limones', 'Media taza de mayonesa', '2 cucharadas de crema agria o yogur natural',
      '1 cucharadita de chipotle o salsa picante', 'Sal',
    ],
    steps: [
      'Corta la cebolla morada en plumas finas y déjala en el jugo de 2 limones con sal mientras preparas lo demás. Ese es el encurtido rápido.',
      'Cocina los deditos sin descongelar: en freidora de aire a 200 grados por 10 a 12 minutos, volteándolos a la mitad, o en horno a 220 grados por 15 minutos.',
      'Corta el repollo en tiras muy finas y el aguacate en tajadas.',
      'Mezcla la mayonesa, la crema agria, el chipotle y el jugo del otro limón.',
      'Calienta las tortillas en una sartén seca 30 segundos por lado.',
      'Arma cada taco con repollo, dos deditos, aguacate, cebolla encurtida, salsa y cilantro.',
    ],
  },
  {
    slug: 'picada-de-mar',
    title: 'Picada de mar en freidora de aire',
    summary: 'Camarones y anillos de calamar apanados con papas a la francesa y dos salsas. Para compartir viendo el partido.',
    tag: 'Para picar', minutes: 30, servings: 4, level: 'Fácil',
    products: [
      { id: 'camarones-apanados', name: 'Camarones apanados finas hierbas', amount: '1 paquete' },
      { id: 'calamar-anillos-apanados', name: 'Anillos de calamar apanados', amount: '1 libra' },
      { id: 'papas-francesas', name: 'Papas francesas precocidas', amount: '1 kilo de la bolsa' },
    ],
    ingredients: [
      'Media taza de mayonesa', '2 cucharadas de pepinillos picados', '1 cucharada de cebolla picada fina',
      'Jugo de 1 limón', 'Perejil picado', '3 cucharadas de salsa de tomate', 'Limones para servir', 'Mejillones gratinados con queso, opcional', 'Trocitos de pescado a la plancha, opcional', 'Sal',
    ],
    steps: [
      'Salsa tártara: mezcla la mitad de la mayonesa con los pepinillos, la cebolla, el limón y el perejil.',
      'Salsa rosada: mezcla el resto de la mayonesa con la salsa de tomate.',
      'Cocina las papas sin descongelar en la freidora de aire a 200 grados por 15 a 18 minutos, agitando la canasta cada 5 minutos. Sálalas y guárdalas calientes en el horno apagado.',
      'Cocina los camarones y los anillos apanados sin descongelar a 200 grados por 8 a 10 minutos, volteándolos a la mitad. Hazlo en tandas para que no queden amontonados.',
      'Sirve todo junto en una tabla con las salsas y los limones.',
    ],
    tip: 'Sin freidora de aire: fríe todo en aceite a 175 grados hasta que esté dorado, en tandas pequeñas.',
  },
]

export const RECIPES: Recipe[] = BASE.map(r => {
  const extra = RECIPE_EXTRAS[r.slug]
  if (!extra) throw new Error(`Falta la explicación de la receta ${r.slug}`)
  return { ...r, ...extra }
})

/** Recetas que usan un producto, primero las que lo tienen como ingrediente principal. */
export function recipesWith(productId: string) {
  return RECIPES
    .filter(r => r.products.some(p => p.id === productId))
    .sort((a, b) => Number(b.products[0].id === productId) - Number(a.products[0].id === productId))
}
