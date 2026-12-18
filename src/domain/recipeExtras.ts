/**
 * La parte explicativa de cada receta: introducción, utensilios, qué alistar antes,
 * un título por paso, cómo saber que está lista, consejos, con qué servirla y cómo guardarla.
 * Se une a cada receta de recipes.ts por su slug.
 */

export interface RecipeExtra {
  /** Explicación larga: qué es el plato y por qué funciona con el producto de la tienda. */
  intro: string
  tools: string[]
  /** Lo que conviene tener listo antes de prender el fogón. */
  before: string[]
  /** Un título corto por cada paso, en el mismo orden de steps. */
  stepTitles: string[]
  doneWhen: string
  tips: string[]
  serveWith: string
  storage: string
}

const FRIO = 'Descongela siempre en la nevera, nunca a temperatura ambiente. Lo que ya descongelaste no lo vuelvas a congelar.'

export const RECIPE_EXTRAS: Record<string, RecipeExtra> = {
  'ceviche-de-camaron': {
    intro: 'El ceviche de camarón a la colombiana es distinto al peruano: el camarón se cocina antes y la salsa lleva salsa de tomate, lo que lo hace más suave y dulce. Es de los platos más fáciles para empezar con mariscos, porque todo el secreto está en no pasar el camarón de cocción y en dejarlo reposar bien frío para que se mezclen los sabores.',
    tools: ['Olla mediana', 'Recipiente grande con agua y hielo', 'Colador', 'Tabla y cuchillo', 'Recipiente de vidrio con tapa'],
    before: [
      'Saca el camarón del congelador a la nevera la noche anterior.',
      'Exprime los limones antes de empezar. Para 6 limones calcula media taza de jugo.',
      'Prepara el recipiente con agua y bastante hielo antes de cocinar el camarón, porque ese paso va muy rápido.',
    ],
    stepTitles: ['Descongela', 'Cocina el camarón', 'Corta la cocción', 'Suaviza la cebolla', 'Pica el resto', 'Prepara la salsa', 'Mezcla y deja reposar', 'Sirve'],
    doneWhen: 'El camarón está listo cuando cambia de gris a rosado y se curva en forma de C. Si se cierra en forma de O, ya se pasó y va a quedar duro.',
    tips: [
      'Si te gusta más ácido, agrega limón al final y prueba antes de servir.',
      'El aguacate échalo justo al servir para que no se oscurezca.',
      FRIO,
    ],
    serveWith: 'Galletas de soda, patacones, chips de plátano o tostadas. Para almuerzo, sírvelo con arroz blanco.',
    storage: 'Dura hasta un día en la nevera en recipiente tapado. Después el limón empieza a endurecer el camarón.',
  },
  'camarones-al-ajillo': {
    intro: 'Un plato español que se volvió favorito en todas partes: camarones grandes cocinados en aceite con ajo hasta que el aceite queda perfumado. Usamos el camarón grande porque se mantiene jugoso por dentro mientras se dora por fuera. Es rápido, pero hay que estar pendiente del fuego, porque el ajo pasa de dorado a quemado en segundos.',
    tools: ['Sartén o cazuela de barro', 'Cuchara de palo', 'Toallas de papel', 'Tabla y cuchillo'],
    before: [
      'Descongela el camarón y déjalo escurriendo en un colador mientras alistas lo demás.',
      'Ten el pan cortado y el perejil picado: cuando los camarones estén listos hay que servir de una vez.',
    ],
    stepTitles: ['Seca el camarón', 'Lamina el ajo', 'Perfuma el aceite', 'Dora los camarones', 'Sazona', 'Sirve caliente'],
    doneWhen: 'El ajo debe quedar del color de la miel clara, nunca café oscuro. Los camarones están cuando están rosados y opacos por dentro.',
    tips: [
      'Sala los camarones al final: si los salas antes, sueltan agua y no doran.',
      'Si quieres más sabor, deja los camarones con la cola puesta.',
      FRIO,
    ],
    serveWith: 'Pan baguette tostado para mojar en el aceite, arroz blanco o pasta corta revuelta en la misma sartén.',
    storage: 'Mejor recién hechos. Si sobran, guárdalos en la nevera máximo un día y caliéntalos a fuego bajo solo un minuto.',
  },
  'arroz-con-camarones': {
    intro: 'El arroz con camarones es un clásico de la costa colombiana y de cualquier almuerzo familiar. El truco es sofreír el camarón al principio solo un minuto y sacarlo, para que suelte su sabor en la olla pero no quede duro. Al final vuelve al arroz y se termina de cocinar con el vapor.',
    tools: ['Olla mediana con tapa', 'Tabla y cuchillo', 'Tenedor para soltar el arroz', 'Jarra para el caldo'],
    before: [
      'Descongela el camarón y sécalo.',
      'Calienta el caldo: el arroz se cocina mejor si el líquido entra caliente.',
      'Pica todas las verduras del sofrito antes de prender el fogón.',
    ],
    stepTitles: ['Sella el camarón', 'Haz el sofrito', 'Agrega tomate y color', 'Tuesta el arroz', 'Agrega el caldo', 'Cocina tapado', 'Vuelve el camarón', 'Sirve'],
    doneWhen: 'El arroz está listo cuando los granos están sueltos y blandos y en el fondo no queda líquido. Pruébalo: debe estar suave pero entero.',
    tips: [
      'No destapes la olla mientras el arroz se cocina tapado, porque se escapa el vapor.',
      'Si te queda húmedo, destápalo y déjalo dos minutos a fuego bajo.',
      FRIO,
    ],
    serveWith: 'Limón, aguacate, patacones y una ensalada de tomate y cebolla.',
    storage: 'Hasta dos días en la nevera. Caliéntalo con una cucharada de agua y tapado para que no se seque.',
  },
  'langostinos-mantequilla-ajo': {
    intro: 'Los langostinos 16 20 son grandes y carnosos, ideales para un plato que luzca. Esta receta los sella a fuego alto para que doren y luego los baña en mantequilla con ajo, una técnica de restaurante muy fácil de hacer en casa. En menos de 20 minutos tienes un plato para una ocasión especial.',
    tools: ['Sartén grande', 'Cuchillo pequeño para limpiar', 'Cuchara para bañar', 'Toallas de papel'],
    before: [
      'Descongela los langostinos en la nevera desde la mañana o la noche anterior.',
      'Decide si los vas a servir con o sin cáscara: con cáscara quedan más jugosos, sin cáscara son más fáciles de comer.',
      'Ralla el limón antes de exprimirlo.',
    ],
    stepTitles: ['Descongela', 'Limpia la vena', 'Sazona', 'Sella a fuego alto', 'Baña en mantequilla', 'Termina con limón'],
    doneWhen: 'Están listos cuando la carne pasa de transparente a blanca con rayas rojas, y al tocarlos se sienten firmes pero no duros.',
    tips: [
      'La sartén debe estar muy caliente antes de poner los langostinos. Si no chisporrotean al entrar, espera un poco más.',
      'Agrega la mantequilla con el fuego bajo, así no se quema.',
      FRIO,
    ],
    serveWith: 'Arroz blanco, puré de papa, pasta con aceite de oliva o una ensalada verde.',
    storage: 'Mejor recién hechos. En la nevera aguantan un día. Caliéntalos a fuego bajo con un poco de mantequilla.',
  },
  'pasta-camarones-cremosa': {
    intro: 'Una pasta cremosa que se hace en lo que se cocina la pasta. El agua de cocción de la pasta tiene almidón, y al agregarla a la salsa la vuelve sedosa y la pega a la pasta. Los camarones se saltean primero y se reservan, así no se pasan mientras haces la salsa.',
    tools: ['Olla grande para la pasta', 'Sartén grande', 'Colador', 'Taza para guardar agua de la pasta'],
    before: [
      'Pon a hervir el agua de la pasta antes de cualquier otra cosa.',
      'Descongela y seca los camarones.',
      'Ralla el parmesano y parte los tomates cherry por la mitad.',
    ],
    stepTitles: ['Cocina la pasta', 'Saltea los camarones', 'Haz la base', 'Agrega crema y queso', 'Une todo', 'Termina'],
    doneWhen: 'La salsa está en su punto cuando cubre la pasta y forma una capa brillante, sin quedar aguada en el fondo del plato.',
    tips: [
      'Saca la pasta un minuto antes de lo que dice el paquete: se termina de cocinar en la salsa.',
      'Si la salsa se espesa mucho al reposar, agrega un chorrito de agua de la pasta.',
      FRIO,
    ],
    serveWith: 'Pan de ajo y una ensalada verde con vinagreta.',
    storage: 'Hasta un día en la nevera. Caliéntala con un poco de leche o agua para que vuelva a quedar cremosa.',
  },
  'cazuela-de-mariscos': {
    intro: 'La cazuela de mariscos es el plato estrella del Pacífico y el Caribe colombiano: una sopa espesa y cremosa con leche de coco y varios productos del mar. El orden es lo más importante: cada producto entra según lo que tarda en cocinarse, primero el pescado y al final el camarón, para que todo quede jugoso al mismo tiempo.',
    tools: ['Olla grande', 'Licuadora, opcional', 'Tabla y cuchillo', 'Cuchara de palo'],
    before: [
      'Descongela todos los productos en la nevera desde la noche anterior.',
      'Pica las verduras y ten a mano el caldo y la leche de coco.',
      'Separa los productos en platos según el orden en que entran a la olla.',
    ],
    stepTitles: ['Alista los productos', 'Haz el sofrito', 'Agrega tomate y vino', 'Cocina el caldo', 'Agrega los mariscos en orden', 'Termina con crema', 'Sirve'],
    doneWhen: 'Está lista cuando el pescado se deshace en lajas al tocarlo, el calamar está blanco y el camarón rosado. El caldo debe cubrir una cuchara como una crema ligera.',
    tips: [
      'No revuelvas fuerte después de agregar el pescado, para que no se deshaga.',
      'Si la quieres más espesa, licúa la mitad del caldo antes de agregar los mariscos.',
      FRIO,
    ],
    serveWith: 'Arroz blanco o con coco, patacones y limón.',
    storage: 'Hasta un día en la nevera. Caliéntala a fuego bajo sin dejarla hervir, para que los mariscos no se endurezcan.',
  },
  'salmon-al-horno-limon': {
    intro: 'El salmón al horno es la forma más fácil de cocinar pescado sin olores en la cocina y sin que se pegue. Como el salmón tiene grasa natural, en el horno queda jugoso sin mucho trabajo. La mezcla de limón, miel y ajo lo carameliza un poco por encima y las verduras se cocinan al lado en la misma bandeja.',
    tools: ['Horno', 'Bandeja para horno', 'Papel aluminio o papel de horno', 'Pincel o cuchara', 'Rallador'],
    before: [
      'Descongela el salmón en la nevera desde la noche anterior.',
      'Precalienta el horno a 200 grados por lo menos 10 minutos antes.',
      'Forra la bandeja con papel para que no se pegue y sea fácil de lavar.',
    ],
    stepTitles: ['Descongela y precalienta', 'Prepara la mezcla', 'Acomoda el salmón', 'Agrega las verduras', 'Hornea', 'Sirve'],
    doneWhen: 'El salmón está listo cuando se separa en lajas al presionarlo con un tenedor y el centro todavía se ve un poco más rosado. Si queda opaco del todo, ya está bien cocido.',
    tips: [
      'Si las porciones son gruesas, dales 2 o 3 minutos más.',
      'Las papas criollas tardan más que el salmón: mételas al horno 10 minutos antes.',
      FRIO,
    ],
    serveWith: 'Arroz, quinua, puré o una ensalada fresca. Los espárragos o las papas ya vienen en la bandeja.',
    storage: 'Hasta dos días en la nevera. Frío queda muy bien desmechado en ensalada o en un sánduche.',
  },
  'salmon-teriyaki': {
    intro: 'El teriyaki es una salsa japonesa dulce y salada que se reduce hasta quedar brillante. Con salmón es una combinación muy famosa, porque la grasa del pescado equilibra el dulce de la salsa. Primero se dora la piel hasta que quede crocante y después se glasea en la misma sartén.',
    tools: ['Sartén antiadherente', 'Espátula', 'Taza para la salsa', 'Cuchara'],
    before: [
      'Descongela el salmón y sácalo de la nevera 10 minutos antes de cocinarlo.',
      'Mezcla la salsa y disuelve la fécula en un poco de agua fría antes de empezar.',
      'Ten el arroz listo o cocinándose.',
    ],
    stepTitles: ['Prepara la salsa', 'Calienta la sartén', 'Dora la piel', 'Glasea', 'Espesa la salsa', 'Sirve'],
    doneWhen: 'La salsa está lista cuando cubre la cuchara y brilla. El salmón está cuando se ve opaco por los lados y el centro sigue jugoso.',
    tips: [
      'No muevas el salmón mientras dora la piel: si lo mueves se pega y se rompe.',
      'Si la salsa se espesa demasiado, agrega una cucharada de agua.',
      FRIO,
    ],
    serveWith: 'Arroz blanco, verduras salteadas como brócoli o habichuela, o fideos.',
    storage: 'Hasta dos días en la nevera. Caliéntalo tapado a fuego bajo con una cucharada de agua.',
  },
  'atun-sellado-ajonjoli': {
    intro: 'El atún sellado se cocina solo por fuera y se deja rosado por dentro, como en los restaurantes japoneses. La costra de ajonjolí le da crocancia y el centro queda suave como mantequilla. Es un plato de pocos minutos, pero la sartén tiene que estar muy caliente.',
    tools: ['Sartén pesada', 'Pinzas', 'Cuchillo bien afilado', 'Plato hondo para el ajonjolí'],
    before: [
      'Descongela el atún en la nevera y sécalo muy bien.',
      'Pon el ajonjolí en un plato y prepara la salsa antes de sellar.',
      'Abre una ventana o prende el extractor: la sartén tiene que estar muy caliente y sale humo.',
    ],
    stepTitles: ['Seca el atún', 'Sazona', 'Cubre con ajonjolí', 'Sella', 'Reposa y corta', 'Prepara la salsa y sirve'],
    doneWhen: 'Por fuera debe quedar una franja cocida de medio centímetro y el centro rosado intenso. Si lo quieres más cocido, déjalo 30 segundos más por lado.',
    tips: [
      'Corta siempre en contra de la fibra, en lonchas delgadas.',
      'Pregunta en la tienda si el lote sirve para comer poco cocido.',
      FRIO,
    ],
    serveWith: 'Ensalada de hojas verdes, arroz blanco, aguacate o fideos fríos.',
    storage: 'Mejor recién hecho. Si sobra, guárdalo en la nevera máximo un día y cómelo frío.',
  },
  'tilapia-al-limon-y-ajo': {
    intro: 'La tilapia es un pescado blanco de sabor suave, perfecto para quienes no son muy amigos del pescado. Esta receta la dora en sartén y la termina con una salsa rápida de mantequilla, ajo y limón que se hace en la misma sartén. Es un almuerzo de diario que sale en 20 minutos.',
    tools: ['Sartén grande', 'Espátula ancha', 'Plato para la harina', 'Toallas de papel'],
    before: [
      'Descongela los filetes en la nevera y sécalos muy bien.',
      'Pica el ajo y el perejil y exprime los limones antes de empezar.',
    ],
    stepTitles: ['Sazona', 'Enharina, opcional', 'Dora los filetes', 'Haz la salsa', 'Termina con limón', 'Sirve'],
    doneWhen: 'El filete está listo cuando se pone blanco del todo y se separa en lajas con un tenedor. Un filete de tilapia tarda unos 3 minutos por lado.',
    tips: [
      'Voltea los filetes una sola vez, con una espátula ancha, para que no se rompan.',
      'La harina ayuda a que doren y a que no se peguen.',
      FRIO,
    ],
    serveWith: 'Arroz con coco, ensalada de aguacate y tomate o papas al vapor.',
    storage: 'Hasta dos días en la nevera. Caliéntalo en sartén a fuego bajo, tapado.',
  },
  'basa-en-salsa-de-coco': {
    intro: 'La basa es un filete blanco, suave y sin espinas que absorbe muy bien las salsas. Cocinada en leche de coco recuerda a los pescados del Pacífico colombiano. El pescado se cocina directamente en la salsa a fuego bajo, así queda jugoso y lleno de sabor.',
    tools: ['Sartén honda con tapa', 'Tabla y cuchillo', 'Cuchara de palo'],
    before: [
      'Descongela la basa en la nevera.',
      'Pica la cebolla, el pimentón, el ajo y el tomate.',
      'Agita bien la lata o caja de leche de coco antes de abrirla.',
    ],
    stepTitles: ['Sazona la basa', 'Haz el sofrito', 'Agrega tomate y color', 'Prepara la salsa', 'Cocina el pescado', 'Sirve'],
    doneWhen: 'Está lista cuando la basa está blanca y se deshace con un tenedor y la salsa está espesa y cremosa.',
    tips: [
      'No revuelvas el pescado dentro de la salsa: mueve la sartén con suavidad para que no se deshaga.',
      'Si te gusta picante, agrega ají al sofrito.',
      FRIO,
    ],
    serveWith: 'Arroz blanco o con coco, patacones y limón.',
    storage: 'Hasta dos días en la nevera. Al día siguiente queda aún más sabrosa.',
  },
  'trucha-con-almendras': {
    intro: 'La trucha con almendras es un clásico de la cocina francesa que en Colombia se volvió típico de los restaurantes de clima frío. La trucha mariposa ya viene abierta y sin espinas grandes, así que se cocina rápido. Las almendras tostadas en mantequilla le dan un sabor a nuez muy especial.',
    tools: ['Sartén grande', 'Espátula ancha', 'Plato para la harina', 'Bandeja para servir'],
    before: [
      'Descongela las truchas en la nevera y sécalas muy bien.',
      'Ten las almendras fileteadas listas: se tuestan muy rápido.',
    ],
    stepTitles: ['Sazona', 'Enharina', 'Dora la trucha', 'Tuesta las almendras', 'Arma la salsa', 'Sirve'],
    doneWhen: 'La trucha está lista cuando la carne se pone de un rosado pálido y opaco y se separa fácil de la piel.',
    tips: [
      'Cocina primero por el lado de la carne y luego por el lado de la piel.',
      'Retira las almendras del fuego apenas estén doradas, porque se queman en segundos.',
      FRIO,
    ],
    serveWith: 'Papas al vapor con perejil, arroz blanco o ensalada verde.',
    storage: 'Mejor recién hecha. En la nevera aguanta un día.',
  },
  'sudado-de-pescado': {
    intro: 'El sudado es la forma más colombiana de cocinar pescado: se cocina tapado sobre un hogao con papa, al vapor de sus propios jugos. No hay que freír nada y el pescado queda suave y bañado en salsa. Es el plato de las abuelas, ideal para un almuerzo de domingo.',
    tools: ['Olla ancha con tapa', 'Tabla y cuchillo', 'Cuchara de palo'],
    before: [
      'Descongela los filetes y sazónalos con anticipación para que tomen sabor.',
      'Pela y corta las papas en rodajas gruesas iguales, para que se cocinen parejo.',
    ],
    stepTitles: ['Sazona el pescado', 'Haz el hogao', 'Cocina las papas', 'Agrega el pescado', 'Cocina tapado', 'Sirve'],
    doneWhen: 'Está listo cuando las papas se atraviesan fácil con un tenedor y el pescado está blanco y se deshace en lajas.',
    tips: [
      'No revuelvas después de poner el pescado: solo mueve la olla con suavidad.',
      'Si el hogao se seca, agrega un poco de agua o caldo.',
      FRIO,
    ],
    serveWith: 'Arroz blanco, aguacate y patacones.',
    storage: 'Hasta dos días en la nevera. Caliéntalo tapado a fuego bajo.',
  },
  'poke-de-salmon': {
    intro: 'El poke viene de Hawái y es un bowl de arroz con pescado marinado y verduras frescas. Es fresco, colorido y se arma como quieras. Los cubos de salmón ya vienen cortados, así que el trabajo es solo marinarlos y armar el bowl.',
    tools: ['Olla para el arroz', 'Bowls hondos', 'Tabla y cuchillo', 'Recipiente para marinar'],
    before: [
      'Cocina el arroz con tiempo, porque tiene que estar frío o tibio.',
      'Descongela los cubos de salmón en la nevera.',
      'Corta todas las verduras antes de marinar el salmón.',
    ],
    stepTitles: ['Prepara el arroz', 'Descongela', 'Marina el salmón', 'Corta las verduras', 'Arma el bowl', 'Termina'],
    doneWhen: 'El salmón está listo cuando cambia un poco de color por fuera con la marinada, después de unos 10 minutos en la nevera.',
    tips: [
      'Si vas a comer el salmón crudo, pregunta en la tienda si el lote es apto y mantenlo siempre en frío.',
      'Si prefieres no comerlo crudo, sella los cubos 30 segundos en una sartén muy caliente.',
      FRIO,
    ],
    serveWith: 'Es un plato completo. Si quieres, agrega edamames, algas o maní tostado.',
    storage: 'Arma y come en el momento. El salmón marinado no lo guardes más de unas horas en la nevera.',
  },
  'bowl-de-atun-picante': {
    intro: 'El bowl de atún picante se inspira en el famoso spicy tuna de los restaurantes de sushi. El atún se mezcla con una mayonesa picante y se sirve sobre arroz con verduras crocantes. Es una forma de comer sushi en casa sin tener que enrollar nada.',
    tools: ['Olla para el arroz', 'Bowls hondos', 'Tabla y cuchillo', 'Recipiente para mezclar'],
    before: [
      'Cocina el arroz y déjalo enfriar.',
      'Descongela los cubos de atún en la nevera.',
      'Corta el repollo muy fino para que quede crocante.',
    ],
    stepTitles: ['Prepara el arroz', 'Descongela', 'Mezcla el atún picante', 'Corta las verduras', 'Arma el bowl', 'Termina'],
    doneWhen: 'Está listo para servir cuando el atún queda bien cubierto con la salsa y frío.',
    tips: [
      'Ajusta la sriracha a tu gusto: empieza con poca y prueba.',
      'Pregunta en la tienda si el lote sirve para comer crudo. Si no, sella los cubos 30 segundos.',
      FRIO,
    ],
    serveWith: 'Es un plato completo. Unas galletas de arroz o nachos le dan crocancia.',
    storage: 'Come en el momento. No guardes el atún mezclado con la salsa.',
  },
  'ensalada-de-surimi': {
    intro: 'El surimi es una pasta de pescado blanco ya cocida, así que esta ensalada no necesita fogón. Se deshilacha y se mezcla con una salsa cremosa y verduras frescas, al estilo de la ensalada kani de los restaurantes japoneses. Lista en 15 minutos.',
    tools: ['Recipiente grande', 'Tabla y cuchillo', 'Pelador'],
    before: [
      'Descongela el surimi en la nevera.',
      'Lava y seca bien las verduras.',
    ],
    stepTitles: ['Descongela', 'Deshilacha', 'Corta las verduras', 'Prepara la salsa', 'Mezcla', 'Sirve'],
    doneWhen: 'Está lista cuando todo queda cubierto con la salsa. Déjala 10 minutos en la nevera para que se integren los sabores.',
    tips: [
      'El mango maduro pero firme le da un dulce muy rico. Si está muy blando, se deshace.',
      'Para hacerla más liviana, cambia la mitad de la mayonesa por yogur natural.',
      FRIO,
    ],
    serveWith: 'Hojas de lechuga, galletas de arroz, aguacate o como relleno de wraps.',
    storage: 'Hasta un día en la nevera, tapada.',
  },
  'calamares-a-la-romana': {
    intro: 'Los calamares a la romana son anillos de calamar envueltos en una masa liviana y fritos hasta quedar dorados. El agua con gas fría es el secreto: hace que la masa quede aireada y crocante. El calamar se fríe muy poco tiempo, porque si se pasa queda chicloso.',
    tools: ['Olla honda o freidora', 'Termómetro, opcional', 'Pinzas o espumadera', 'Papel absorbente', 'Dos recipientes'],
    before: [
      'Descongela el calamar y sécalo muy bien.',
      'Mete el agua con gas en la nevera para que esté bien fría.',
      'Ten listo un plato con papel absorbente al lado del fogón.',
    ],
    stepTitles: ['Seca el calamar', 'Prepara la masa', 'Calienta el aceite', 'Enharina y pasa por la masa', 'Fríe en tandas', 'Sirve'],
    doneWhen: 'Están listos cuando la masa está dorada y crocante, más o menos a los 2 minutos. Más tiempo endurece el calamar.',
    tips: [
      'Fríe pocos anillos a la vez para que el aceite no se enfríe.',
      'Sala apenas salen del aceite, cuando todavía están calientes.',
      FRIO,
    ],
    serveWith: 'Limón, mayonesa con ajo, salsa tártara o una ensalada fresca.',
    storage: 'Se comen recién hechos. Si sobran, caliéntalos en la freidora de aire o en el horno para que vuelvan a quedar crocantes.',
  },
  'gyozas-doradas': {
    intro: 'Las gyozas son empanaditas japonesas rellenas. La forma tradicional de cocinarlas combina dos técnicas en la misma sartén: primero se doran por debajo y después se cocinan al vapor con la sartén tapada. Así quedan crocantes por la base y suaves por encima.',
    tools: ['Sartén antiadherente con tapa', 'Espátula', 'Taza con agua', 'Taza para la salsa'],
    before: [
      'No las descongeles: van directo del congelador a la sartén.',
      'Ten la tapa de la sartén y la taza de agua a mano, porque hay que taparlas rápido.',
      'Prepara la salsa antes de empezar.',
    ],
    stepTitles: ['Sácalas del congelador', 'Acomódalas', 'Dora la base', 'Cocina al vapor', 'Vuelve a dorar', 'Prepara la salsa y sirve'],
    doneWhen: 'Están listas cuando la masa de arriba se ve transparente, se evaporó toda el agua y la base está dorada y crocante.',
    tips: [
      'Echa el agua con cuidado y tapa de inmediato, porque salpica.',
      'Si se pegan, deja la sartén un minuto más destapada y se sueltan solas.',
    ],
    serveWith: 'Arroz blanco, sopa miso o verduras salteadas. Para picar, solas con la salsa.',
    storage: 'Las que no cocines, devuélvelas de inmediato al congelador. Las cocinadas se comen en el momento.',
  },
  'tacos-de-pescado': {
    intro: 'Los tacos de pescado son típicos de Baja California, en México. Esta versión usa deditos de tilapia apanados de la tienda, así que no hay que freír ni empanizar. Con cebolla encurtida, repollo crocante y una salsa cremosa con chipotle quedan como en un restaurante.',
    tools: ['Freidora de aire u horno', 'Sartén para las tortillas', 'Tabla y cuchillo', 'Recipiente para la salsa'],
    before: [
      'Encurte la cebolla primero, porque necesita unos minutos en el limón.',
      'Los deditos van congelados directo a la freidora o al horno.',
    ],
    stepTitles: ['Encurte la cebolla', 'Cocina los deditos', 'Corta las verduras', 'Prepara la salsa', 'Calienta las tortillas', 'Arma los tacos'],
    doneWhen: 'Los deditos están listos cuando están dorados y crocantes por fuera y calientes en el centro.',
    tips: [
      'Calienta las tortillas justo antes de armar, para que estén suaves.',
      'Si no tienes chipotle, usa unas gotas de salsa picante y una pizca de paprika ahumada.',
    ],
    serveWith: 'Limones, guacamole y nachos.',
    storage: 'Arma en el momento. La salsa y la cebolla encurtida duran tres días en la nevera.',
  },
  'picada-de-mar': {
    intro: 'Una picada para compartir hecha toda en freidora de aire, sin olor a fritura en la casa. Los camarones y los anillos de calamar apanados ya vienen listos para cocinar, así que el trabajo es solo preparar las dos salsas mientras la freidora hace lo suyo.',
    tools: ['Freidora de aire u horno', 'Dos recipientes para las salsas', 'Tabla o bandeja para servir'],
    before: [
      'Todo va congelado directo a la freidora: no descongeles nada.',
      'Prepara las salsas primero y guárdalas en la nevera.',
      'Precalienta la freidora 3 minutos.',
    ],
    stepTitles: ['Prepara la salsa tártara', 'Prepara la salsa rosada', 'Cocina las papas', 'Cocina los apanados', 'Sirve'],
    doneWhen: 'Todo está listo cuando está dorado y crocante. Si muerdes un camarón, debe estar caliente en el centro.',
    tips: [
      'No llenes la canasta: si se amontona, no queda crocante.',
      'Agita la canasta a la mitad de la cocción para que doren parejo.',
    ],
    serveWith: 'Limones, las dos salsas y una cerveza o limonada bien fría.',
    storage: 'Se come recién hecha. Lo que sobre se vuelve a calentar 3 minutos en la freidora.',
  },
}
