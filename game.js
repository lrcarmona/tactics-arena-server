// Tlachco del Quinto Sol: estrategia por turnos en la arena de obsidiana.
// 8.21 (Luis): nuevo nombre y logotipo; cada personaje lleva su
// historia flotando a un costado en galeria, detalle, visor y lobby.
// Cada 52 años, al cerrarse la atadura de los años, el sol Tonatiuh
// se apaga sobre el lago de Texcoco. Dos casas hermanas, la Casa del
// Lago (azul, Tenochtitlan) y la Casa del Fuego (roja, Tlatelolco),
// se enfrentan en el Tlachco de Obsidiana, la arena de piedra que
// flota entre las dos ciudades: la casa vencedora enciende el Fuego
// Nuevo en el Cerro de la Estrella y el Quinto Sol vuelve a nacer.
// Los campeones son guerreros, sacerdotes y dioses que bajan a la
// arena; cada uno pelea según su tonalli, su destino. Lógica pura:
// app, servidor y pruebas.
(function (global) {
  'use strict';
  // El Tlachco de Obsidiana tiene 11 filas con este 11 filas con este
  // recorte exacto, de arriba a abajo: una línea de 7 cuadros, una
  // de 9, 7 de 11, una de 9 y una de 7. Total: 7+9+11*7+9+7 = 109
  // casillas. Cada fila va centrada: la de 7 ocupa x=2..8 y la de 9
  // x=1..9; las 12 esquinas restantes no existen en el tablero.
  var BOARD = 11;
  var FILAS_TABLERO = [7, 9, 11, 11, 11, 11, 11, 11, 11, 9, 7];
  function enTablero(x, y) {
    if (!Number.isInteger(x) || !Number.isInteger(y) ||
        x < 0 || x >= BOARD || y < 0 || y >= BOARD) return false;
    var inicio = (BOARD - FILAS_TABLERO[y]) / 2;
    return x >= inicio && x < inicio + FILAS_TABLERO[y];
  }
  var TAMANO_EQUIPO = 10;
  // Direcciones: 0 norte (-y), 1 este (+x), 2 sur (+y), 3 oeste (-x)
  var DIRS = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }];
  var NOMBRES_DIR = ['norte', 'este', 'sur', 'oeste'];

  var CLASSES = {
    caballero: { nombre: 'Guerrero Jaguar', clase: 'Caballero · primera línea', arma: 'Macuahuitl y escudo chimalli (espada y escudo)', icono: '🐆', rol: 'Caballero', iconoClase: '🛡️', limite: 3, limiteRapida: 2, vida: 36, movimiento: 3, alcance: 1, dano: 11,
      tipoAtaque: 'fisico', armaduraFisica: 5, armaduraMagica: 1, bloqueo: 25, recuperacion: 2,
      desc: 'Ocelopilli de la Casa del Lago: capturó prisioneros para el templo y ganó su piel de jaguar. Pelea en primera línea, con el chimalli al frente, para que el Fuego Nuevo arda de su lado.',
      habilidad: { nombre: 'Zarpazo del jaguar', enfriamiento: 3, desc: 'Golpe de macuahuitl cuerpo a cuerpo con Poder 30.' } },
    arquero: { nombre: 'Guerrero Águila', clase: 'Explorador · tiro largo', arma: 'Arco de tiro largo', icono: '🦅', rol: 'Arquero', iconoClase: '🏹', limite: 2, limiteRapida: 1, vida: 21, movimiento: 3, alcance: 4, dano: 8,
      tipoAtaque: 'fisico', armaduraFisica: 1, armaduraMagica: 1, recuperacion: 1,
      desc: 'Cuauhpilli, guerrero águila: desde las chinampas del lago caza con su arco a quien se exponga. Su flecha lleva una pluma de quetzal para que Tonatiuh la guíe.',
      habilidad: { nombre: 'Tiro largo del sol', enfriamiento: 2, desc: 'Tiro largo en línea recta, alcance 5, Poder 24.' } },
    mago: { nombre: 'Nahual de Tezcatlipoca', clase: 'Mago del espejo', arma: 'Espejo de obsidiana humeante', icono: '🪞', rol: 'Mago', iconoClase: '🔮', limite: 2, limiteRapida: 1, vida: 19, movimiento: 2, alcance: 2, dano: 12,
      tipoAtaque: 'magico', armaduraFisica: 0, armaduraMagica: 4, recuperacion: 2,
      desc: 'Nahual al servicio de Tezcatlipoca, el Espejo Humeante. En su espejo de obsidiana ve el destino de los enemigos y lo quiebra en cruz.',
      habilidad: { nombre: 'Espejo humeante', enfriamiento: 3, desc: 'Poder 22 al enemigo elegido y Poder 10 a TODOS en la cruz de 5 (aliados también).' } },
    clerigo: { nombre: 'Ticitl de Xochiquetzal', clase: 'Clérigo · soporte', arma: 'Canto de flores de Xochiquetzal que recorre toda la arena', icono: '🌺', rol: 'Sanador', iconoClase: '✚', limite: 1, limiteRapida: 1, vida: 23, movimiento: 3, alcance: 0, dano: 0, cura: 6, curaHabilidad: 10,
      tipoAtaque: 'magico', armaduraFisica: 1, armaduraMagica: 3, recuperacion: 2,
      desc: 'Ticitl, partera y curandera de Xochiquetzal. Su canto de flores recorre toda la arena por el viento del lago y cierra las heridas de su casa, estén donde estén.',
      habilidad: { nombre: 'Misa de flores', enfriamiento: 2, desc: 'Su canto de flores cura 10 de vida a todos los aliados heridos de su casa (incluida ella).' } },
    golem: { nombre: 'Guardián de Piedra', clase: 'Gólem de piedra', arma: 'Puños de piedra tallada', icono: '🗿', rol: 'Gólem', iconoClase: '🪨', limite: 2, limiteRapida: 1, vida: 54, movimiento: 2, alcance: 1, dano: 12,
      tipoAtaque: 'fisico', armaduraFisica: 7, armaduraMagica: 0, bloqueo: 20, recuperacion: 3,
      desc: 'Guardián tallado en la piedra del Templo Mayor, con serpientes de Coatlicue en el pecho. Junto a él, los aliados se sienten protegidos por la montaña.',
      habilidad: { nombre: 'Temblor de la tierra', enfriamiento: 3, desc: 'Poder 12 a TODOS en los 8 cuadros que lo rodean (aliados también).' } },
    asesino: { nombre: 'Itzpapálotl', clase: 'Asesino · ataque múltiple', arma: 'Cuchillos gemelos de obsidiana', icono: '🦋', rol: 'Asesino', iconoClase: '🗡️', limite: 2, limiteRapida: 1, vida: 17, movimiento: 4, alcance: 1, dano: 10,
      tipoAtaque: 'fisico', armaduraFisica: 1, armaduraMagica: 1, recuperacion: 1,
      desc: 'Itzpapálotl, la mariposa de obsidiana que bajó de Tamoanchan. Gira entre los enemigos y sus cuchillos gemelos alcanzan a los de sus 4 lados.',
      habilidad: { nombre: 'Ataque múltiple de obsidiana', enfriamiento: 3, desc: 'Poder 14 a TODOS en los 4 cuadros pegados a sus lados (aliados también; las diagonales no). Si le quedan menos de 4 de vida, gana la habilidad de explotar: 99 de daño sin armadura a TODOS los de su alrededor (los 8 cuadros que la rodean, aliados también) y ella cae.' } },
    piromante: { nombre: 'Xiuhtecuhtli', clase: 'Piromante · fuego en área', arma: 'Brasero de fuego turquesa', icono: '🔥', rol: 'Piromante', iconoClase: '🔥', limite: 2, limiteRapida: 1, vida: 20, movimiento: 2, alcance: 3, dano: 9,
      tipoAtaque: 'magico', armaduraFisica: 0, armaduraMagica: 2, recuperacion: 2,
      desc: 'Xiuhtecuhtli, señor del fuego turquesa que arde en el centro del mundo. Su brasero cae en cruz de 5 cuadros y castiga a los que se agrupan.',
      habilidad: { nombre: 'Brasero turquesa', enfriamiento: 3, desc: 'Fuego en cruz de 5 cuadros: Poder 15 al objetivo y a TODOS en sus 4 lados (aliados también).' } },
    encantadora: { nombre: 'Xochipilli', clase: 'Encantadora · control', arma: 'Canto que potencia aliados y les recupera el turno', icono: '🌼', rol: 'Encantadora', iconoClase: '💫', limite: 1, limiteRapida: 1, vida: 20, movimiento: 3, alcance: 3, dano: 6,
      tipoAtaque: 'magico', armaduraFisica: 0, armaduraMagica: 4, recuperacion: 2,
      desc: 'Xochipilli, príncipe de las flores y el canto. No hiere: su música da fuerza a un aliado y le devuelve el turno, como el amanecer devuelve el día.',
      habilidad: { nombre: 'Canto que recupera el turno', enfriamiento: 3, desc: 'A alcance 3: un aliado recupera su turno (sin recuperación ni parálisis, habilidad 1 turno antes) y gana +4 Poder y +10 Armadura. Sin daño directo.' } },
    // ---- Piezas especiales (se ganan en eventos) ----
    dragon: { nombre: 'Quetzalcóatl', clase: 'Dragón mago · vuela', arma: 'Aliento de viento en línea', icono: '🐍', rol: 'Dragón mago', iconoClase: '🐉', limite: 1, limiteRapida: 1, vida: 40, movimiento: 4, alcance: 2, dano: 11, especial: true, vuela: true,
      tipoAtaque: 'magico', armaduraFisica: 3, armaduraMagica: 3, bloqueo: 10, recuperacion: 3,
      desc: 'Quetzalcóatl, la Serpiente Emplumada que trajo el viento y el calendario. Vuela sobre la arena y su aliento barre en línea recta.',
      habilidad: { nombre: 'Aliento de viento', enfriamiento: 3, desc: 'Poder 28 en línea recta a TODOS hasta 3 casillas (aliados también).' } },
    bruja: { nombre: 'Mictecacíhuatl', clase: 'Bruja de magia oscura', arma: 'Espinas negras en línea recta', icono: '💀', rol: 'Bruja', iconoClase: '🌑', limite: 1, limiteRapida: 1, vida: 18, movimiento: 3, alcance: 4, dano: 7, especial: true,
      tipoAtaque: 'magico', armaduraFisica: 0, armaduraMagica: 5, recuperacion: 2,
      desc: 'Mictecacíhuatl, señora del Mictlán, la tierra de los muertos. Sus espinas negras viajan en línea recta 4 cuadros y envenenan a todos los alineados.',
      habilidad: { nombre: 'Espinas negras del Mictlán', enfriamiento: 3, desc: 'Espinas en línea recta hasta 4: Poder 14 y veneno (5 por turno, 2 turnos) a TODOS los alineados (aliados también).' } },
    golemhielo: { nombre: 'Tláloc', clase: 'Gólem de hielo y lluvia', arma: 'Tridente de lluvia helada', icono: '🌧', rol: 'Gólem de hielo', iconoClase: '❄️', limite: 1, limiteRapida: 1, vida: 46, movimiento: 2, alcance: 2, dano: 0, especial: true,
      tipoAtaque: 'fisico', armaduraFisica: 6, armaduraMagica: 2, bloqueo: 15, recuperacion: 3,
      desc: 'Tláloc, señor de la lluvia que vive en el monte. No hiere: congela a los enemigos con su tormenta y les roba el próximo turno.',
      habilidad: { nombre: 'Tormenta de Tláloc', enfriamiento: 3, desc: 'Tormenta en cruz de 5 cuadros a alcance 2: congela a TODOS en la cruz, objetivo y sus 4 lados (aliados también) (pierden su próximo turno y se mueven menos). Sin daño directo.' } },
    jinete: { nombre: 'Xólotl', clase: 'Jinete de bestia', arma: 'Macuahuitl sobre su xoloitzcuintle', icono: '🐕', rol: 'Jinete', iconoClase: '🐾', limite: 1, limiteRapida: 1, vida: 29, movimiento: 4, alcance: 1, dano: 10, especial: true,
      tipoAtaque: 'fisico', armaduraFisica: 3, armaduraMagica: 1, bloqueo: 10, recuperacion: 2,
      desc: 'Xólotl, el que guía a las almas con su xoloitzcuintle. Cruza la arena a toda velocidad y carga contra quien se le ponga enfrente.',
      habilidad: { nombre: 'Carga del xolo', enfriamiento: 3, desc: 'Se lanza junto a un enemigo a distancia 2 a 4 y le golpea con Poder 25.' } },
    // ---- Altares, bestias y guardianes de la arena ----
    torrebarrera: { nombre: 'Altar de Barrera', clase: 'Altar de jade · barrera', arma: 'Barrera de jade: protege aliados pegados y bloquea avance y visión', icono: '🛡', rol: 'Torre barrera', iconoClase: '🏰', limite: 1, limiteRapida: 1, vida: 48, movimiento: 0, alcance: 1, dano: 3, inmovil: true, ward: true,
      tipoAtaque: 'fisico', armaduraFisica: 8, armaduraMagica: 4, bloqueo: 30, recuperacion: 2,
      desc: 'Altar de jade levantado en la orilla del tlachco. No se mueve: su barrera protege a los aliados pegados y corta el avance y la visión.',
      habilidad: { nombre: 'Muro de jade', enfriamiento: 3, desc: 'Bloquea: aliados pegados +30 de Armadura y enemigos pegados ralentizados. Sin daño directo.' } },
    torrerayo: { nombre: 'Altar del Relámpago', clase: 'Altar de Ehécatl · rayo', arma: 'Rayo eléctrico de Ehécatl a distancia', icono: '⚡', rol: 'Torre relámpago', iconoClase: '⚡', limite: 1, limiteRapida: 1, vida: 26, movimiento: 0, alcance: 4, dano: 11, inmovil: true, ward: true, danoVerdadero: true,
      tipoAtaque: 'magico', armaduraFisica: 2, armaduraMagica: 3, recuperacion: 2,
      desc: 'Altar consagrado a Ehécatl, el viento que anuncia la lluvia. Desde su cristal turquesa lanza rayos a lo lejos, sin moverse de su sitio.',
      habilidad: { nombre: 'Descarga del cielo', enfriamiento: 3, desc: 'A alcance 4: Poder 30 de daño verdadero al objetivo y Poder 15 verdadero a TODOS en la cruz de 5 (aliados también). No se puede bloquear: la armadura no lo reduce.' } },
    dragontirano: { nombre: 'Cipactli', clase: 'Dragón tirano', arma: 'Fauces primordiales', icono: '🐊', rol: 'Dragón tirano', iconoClase: '🦖', limite: 1, limiteRapida: 1, vida: 44, movimiento: 3, alcance: 1, dano: 13,
      tipoAtaque: 'fisico', armaduraFisica: 5, armaduraMagica: 2, bloqueo: 10, recuperacion: 3,
      desc: 'Cipactli, la bestia primordial de la que se hizo la tierra. Sus fauces no perdonan: mucha vida, daño brutal cuerpo a cuerpo.',
      habilidad: { nombre: 'Mordida primordial', enfriamiento: 3, desc: 'Poder 34 cuerpo a cuerpo y veneno (5 por turno, 2 turnos).' } },
    furgon: { nombre: 'Ahuízotl de Carga', clase: 'Bestia del lago · carga', arma: 'Embestida con su carga de guerra', icono: '🦦', rol: 'Bestia de carga', iconoClase: '🐾', limite: 1, limiteRapida: 1, vida: 38, movimiento: 3, alcance: 1, dano: 9,
      tipoAtaque: 'fisico', armaduraFisica: 4, armaduraMagica: 1, bloqueo: 10, recuperacion: 2,
      desc: 'Ahuízotl, la bestia del lago que arrastra a los descuidados. Carga las ofrendas de guerra y embiste con todo su peso al frente.',
      habilidad: { nombre: 'Carga pesada', enfriamiento: 3, desc: 'Se lanza junto a un enemigo a distancia 2 a 4 y le golpea con Poder 22.' } },
    espiritu: { nombre: 'Chaneque de Humo', clase: 'Espíritu venenoso', arma: 'Humo venenoso a distancia corta', icono: '👻', rol: 'Espíritu venenoso', iconoClase: '☠️', limite: 1, limiteRapida: 1, vida: 16, movimiento: 4, alcance: 2, dano: 6,
      tipoAtaque: 'magico', armaduraFisica: 0, armaduraMagica: 3, recuperacion: 1,
      desc: 'Chaneque de humo que escapa de los manantiales. Rápido y frágil, su humo venenoso enferma a quien toca.',
      habilidad: { nombre: 'Nube venenosa', enfriamiento: 3, desc: 'A alcance 3: Poder 8 y veneno a TODOS en la cruz de 5 (aliados también).' } },
    golemlodo: { nombre: 'Guardián de Lodo', clase: 'Gólem de lodo', arma: 'Puños de lodo que atrapan', icono: '🟤', rol: 'Gólem de lodo', iconoClase: '🪨', limite: 2, limiteRapida: 1, vida: 50, movimiento: 2, alcance: 1, dano: 10,
      tipoAtaque: 'fisico', armaduraFisica: 5, armaduraMagica: 3, bloqueo: 15, recuperacion: 3,
      desc: 'Guardián nacido del lodo del lago de Texcoco. Lento y pesadísimo; su lodo atrapa y frena a los enemigos que se le pegan.',
      habilidad: { nombre: 'Lodo que atrapa', enfriamiento: 3, desc: 'Poder 12 a TODOS en los 8 cuadros que lo rodean (aliados también); quedan ralentizados.' } },
    golememboscada: { nombre: 'Guardián Emboscado', clase: 'Gólem de emboscada', arma: 'Cuchillas de obsidiana desde la sombra', icono: '🗡', rol: 'Gólem emboscada', iconoClase: '🪨', limite: 1, limiteRapida: 1, vida: 34, movimiento: 3, alcance: 1, dano: 12,
      tipoAtaque: 'fisico', armaduraFisica: 4, armaduraMagica: 2, bloqueo: 10, recuperacion: 2,
      desc: 'Guardián de obsidiana que espera en la sombra del tlachco. Aparece junto al enemigo, donde nadie lo esperaba, y golpea fuerte.',
      habilidad: { nombre: 'Emboscada de obsidiana', enfriamiento: 3, desc: 'Aparece junto a un enemigo a distancia 2 a 5 y le golpea con Poder 27.' } }
  };
  var ORDEN = ['caballero', 'arquero', 'mago', 'clerigo', 'golem', 'asesino', 'piromante', 'encantadora',
    'torrebarrera', 'torrerayo', 'golemlodo', 'golememboscada', 'dragontirano', 'furgon', 'espiritu'];
  var ESPECIALES = ['dragon', 'bruja', 'golemhielo', 'jinete'];
  var TODAS = ORDEN.concat(ESPECIALES);
  // 8.7 (Luis): niveles de pieza, espejo del catálogo de la
  // colección. Básicas = hueste inicial libre; avanzadas y élite
  // se desbloquean subiendo de nivel. La IA arranca solo con
  // básicas y sube con el usuario (ver equipoIA).
  var BASICAS = ['caballero', 'arquero', 'mago', 'clerigo', 'golem',
    'asesino', 'piromante', 'encantadora'];
  var AVANZADAS = ['torrebarrera', 'espiritu', 'golemlodo', 'furgon',
    'torrerayo', 'golememboscada'];
  var ELITES = ['jinete', 'bruja', 'golemhielo', 'dragontirano', 'dragon'];

  // 8.21 (Luis): la historia de cada personaje, para mostrarla
  // flotando a su costado en la pantalla (galeria, detalle, visor
  // grande y heroe del lobby). La desc corta sigue en la ficha.
  var HISTORIAS = {
    caballero: 'Nació entre las chinampas de Tenochtitlan y de niño remaba llevando flores al mercado. En su primera guerra capturó a un rival sin herirlo y los sacerdotes le dieron la piel de jaguar. Desde entonces pelea en primera línea: dice que su chimalli no protege solo su cuerpo, protege el amanecer de su casa.',
    arquero: 'Creció cazando patos entre los tulares del lago, donde aprendió a leer el viento antes de soltar la flecha. Una pluma de quetzal cayó sobre su arco el día que entró a la orden del águila. En el tlachco espera paciente: un solo tiro suyo puede cambiar el turno.',
    mago: 'De joven miró demasiado tiempo un espejo de obsidiana y vio en él dos futuros peleando. Tezcatlipoca le dejó quedarse con el espejo a cambio de servirle en la arena. Cada cruz que quiebra es un destino que él eligió romper.',
    clerigo: 'Aprendió el canto de flores de su abuela, partera de Xochiquetzal, mientras ayudaba a nacer a medio barrio. Su voz no conoce distancias: viaja con el viento del lago hasta el aliado más lejano. Cuando canta, hasta las piedras del tlachco parecen florecer.',
    golem: 'Fue tallado de una sola piedra del Templo Mayor y despertó cuando el primer Fuego Nuevo tocó su pecho de serpientes. No habla, pero los guerreros duermen tranquilos junto a él. Si la tierra tiembla a su alrededor, es que la montaña decidió pelear.',
    asesino: 'Bajó de Tamoanchan convertida en mariposa de obsidiana, con cuchillos en vez de alas. Gira tan rápido que solo alcanzan a verla quienes están pegados a sus lados. Y si su vida casi se apaga, su último vuelo se vuelve explosión de estrellas negras.',
    piromante: 'Guarda el fuego turquesa que arde en el centro del mundo, el que nunca debe apagarse. Su brasero ha encendido templos, cocinas y corazones valientes. En la arena lo deja caer en cruz, para recordar que el fuego también sabe dibujar.',
    encantadora: 'Xochipilli aprendió música antes que a caminar y su flauta hacía bailar a las flores del jardín. No levanta armas: devuelve el turno a un aliado como el amanecer devuelve el día. Quien escucha su canto pelea dos veces.',
    dragon: 'Quetzalcóatl bajó del cielo trayendo el viento, el calendario y la promesa de volver. Su cuerpo de serpiente emplumada cruza la arena volando, sin tocar las casillas. Su aliento no quema: barre en línea recta todo lo que se le atraviesa.',
    bruja: 'Mictecacíhuatl reina en el Mictlán, donde guarda los huesos de quienes ya cruzaron los nueve niveles. Sube al tlachco solo cuando el sol está por apagarse. Sus espinas negras viajan en línea recta y dejan veneno de ultratumba.',
    golemhielo: 'Tláloc lo formó con granizo de la cima del monte y le dio un corazón de tormenta. No busca herir: congela el paso y roba el próximo turno, como la helada roba la mañana. Donde pisa, el lago se queda quieto.',
    jinete: 'Xólotl guía a las almas en su viaje y conoce todos los caminos, incluso los que cruzan la arena. Su xoloitzcuintle huele el miedo antes que nadie. Cuando carga, llega desde lejos y golpea como trueno que encontró su blanco.',
    torrebarrera: 'Este altar de jade fue levantado en la orilla del tlachco por canteros de las dos casas, cuando aún eran hermanas. No se mueve porque su promesa es quedarse: proteger a los aliados pegados y cortar el avance enemigo. Su muro ha visto pasar generaciones de campeones.',
    torrerayo: 'Consagrado a Ehécatl, el viento que anuncia la lluvia, su cristal turquesa guarda un rayo que nunca duerme. No se mueve de su sitio, pero su descarga cruza la arena sin que armadura alguna la detenga. Es daño verdadero: el cielo no negocia.',
    dragontirano: 'Cipactli existía antes que la tierra: de su cuerpo se hicieron los montes y los ríos. Duerme bajo el lago y solo despierta cuando el Quinto Sol peligra. Sus fauces primordiales no conocen escudo que las frene.',
    furgon: 'El ahuízotl arrastraba ofrendas por los canales y aprendió a embestir con todo su peso. Los descuidados que se acercaban a la orilla desaparecían entre las aguas. En el tlachco carga de frente, como una canoa de guerra sin frenos.',
    espiritu: 'Este chaneque escapó de un manantial llevando humo en vez de sombra. Es rápido, frágil y travieso: nadie lo atrapa dos veces en el mismo cuadro. Su nube venenosa enferma en cruz a quien se agrupe demasiado.',
    golemlodo: 'Nació del lodo del lago de Texcoco, amasado por siglos de chinampas y templos hundidos. Es lento y pesadísimo, pero su lodo atrapa los pies de quien se le pega. Pelear contra él es pelear contra el propio lago.',
    golememboscada: 'Tallado en obsidiana negra, aprendió a esperar en la sombra del tlachco sin respirar. Aparece junto al enemigo donde nadie lo esperaba, con las cuchillas ya en el aire. Su primera lección fue simple: la sorpresa también es un arma.'
  };
  TODAS.forEach(function (t) { CLASSES[t].historia = HISTORIAS[t] || CLASSES[t].desc; });
  var NOMBRE_JUEGO = 'Tlachco del Quinto Sol';
  var EQUIPO_CLASICO = ['caballero', 'arquero', 'mago', 'clerigo', 'golem',
    'asesino', 'piromante', 'encantadora', 'dragon', 'jinete'];

  // ---- La Ley del Tonalli: cómo se calcula el daño ----
  // Daño real = (Poder + Bonos) × (1 - (Armadura + Bonos de
  // armadura)/100), con redondeo .5 hacia arriba: el tonalli del
  // atacante choca contra la armadura del defensor y solo pasa el
  // porcentaje que la armadura no detiene. El Guardián de Piedra
  // protege a los aliados pegados (+15 Armadura) y el Altar de
  // Barrera a los suyos (+20). De frente +10 Armadura (el Jaguar
  // +20 por su chimalli), por la espalda -10. Ocupar un altar
  // capturado da +4 Poder. Tras atacar, cada campeón entra en
  // enfriamiento; su especial tiene el suyo además.
  var TABLA_PODER_ARMADURA = {
    caballero: [22, 35, 2], arquero: [18, 10, 1], mago: [20, 15, 2],
    clerigo: [0, 10, 2], golem: [18, 55, 3], asesino: [18, 10, 1],
    piromante: [15, 5, 2], encantadora: [0, 5, 2], dragon: [24, 20, 3],
    bruja: [24, 5, 2], golemhielo: [0, 50, 3], jinete: [19, 25, 2],
    torrebarrera: [0, 60, 2], torrerayo: [30, 20, 3],
    dragontirano: [28, 35, 3], furgon: [16, 30, 2], espiritu: [12, 0, 1],
    golemlodo: [20, 45, 3], golememboscada: [20, 25, 2]
  };
  // Poder del especial (centro/objetivo) y de su área, si la tiene.
  var PODER_HABILIDAD = {
    caballero: 30, arquero: 24, mago: 22, clerigo: 0, golem: 12,
    asesino: 14, piromante: 15, encantadora: 0, dragon: 28, bruja: 14,
    golemhielo: 0, jinete: 25, torrebarrera: 0, torrerayo: 30,
    dragontirano: 34, furgon: 22, espiritu: 8, golemlodo: 12,
    golememboscada: 27
  };
  var PODER_AREA_HABILIDAD = { mago: 10, piromante: 15, torrerayo: 15 };
  // 8.47 (Luis): como en el juego original NO hay ataque de
  // oportunidad al salir de una casilla ni al huir. Lo que sí
  // hay es bloqueo por orientación contra daño físico o de
  // proyectil: de frente se usa el bloqueo base completo, por
  // el flanco la mitad y por la espalda 0%. Si bloquea, el
  // daño queda en 0. La magia y el daño verdadero lo ignoran.
  var TABLA_BLOQUEO = {
    caballero: 25, arquero: 15, mago: 5, clerigo: 5, golem: 20,
    asesino: 20, piromante: 5, encantadora: 5, dragon: 10,
    bruja: 5, golemhielo: 15, jinete: 10, torrebarrera: 30,
    torrerayo: 0, dragontirano: 10, furgon: 10, espiritu: 10,
    golemlodo: 15, golememboscada: 10
  };
  var FORMULA_DANO = 'Daño real = (Poder + Bonos) × (1 - (Armadura + ' +
    'Bonos de armadura)/100), redondeo .5 hacia arriba.';
  TODAS.forEach(function (t) {
    var v = TABLA_PODER_ARMADURA[t];
    CLASSES[t].poder = v[0];
    CLASSES[t].armadura = v[1];
    CLASSES[t].enfriamientoAtaque = v[2];
    CLASSES[t].recuperacion = v[2];
    CLASSES[t].dano = v[0]; // compatibilidad: dano = Poder base
    CLASSES[t].armaduraFisica = v[1];
    CLASSES[t].armaduraMagica = v[1];
    CLASSES[t].bloqueo = TABLA_BLOQUEO[t] || 0;
    CLASSES[t].poderHabilidad = PODER_HABILIDAD[t] || 0;
    CLASSES[t].sinDanoDirecto = ['clerigo', 'encantadora',
      'torrebarrera', 'golemhielo'].indexOf(t) >= 0;
  });
  function redondeoMitadArriba(x) { return Math.floor(x + 0.5 + 1e-9); }
  function danoFormula(poder, bonos, armadura, bonosArmadura) {
    var total = Math.max(0, Math.min(85, (armadura || 0) +
      (bonosArmadura || 0)));
    return Math.max(0, redondeoMitadArriba(((poder || 0) + (bonos || 0)) *
      (1 - total / 100)));
  }

  // ---- Patrones de ataque de cada campeón ----
  // Cada campeón golpea con la forma de su tonalli: el fuego de
  // Xiuhtecuhtli cae en cruz de 5, Itzpapálotl gira alrededor, el
  // espejo del Nahual quiebra en cruz y el canto de la Ticitl
  // recorre toda la arena. El objetivo principal recibe el daño
  // completo; los demás dentro del patrón, el daño de área.
  var PATRONES_AREA = {
    uno: { tipo: 'uno', nombre: 'Un solo objetivo', icono: '🎯',
      desc: 'Golpea solo al objetivo elegido.' },
    cruz: { tipo: 'cruz', nombre: 'Cruz de 5 cuadros', icono: '✚',
      desc: 'El golpe cae en el cuadro elegido y en sus 4 lados (cruz de 5).' },
    alrededor: { tipo: 'alrededor', nombre: 'Alrededor (8 cuadros)', icono: '◎',
      desc: 'Golpea a TODOS en los 8 cuadros que rodean a la unidad (aliados también).' },
    lados4: { tipo: 'lados4', nombre: '4 lados alrededor', icono: '✦',
      desc: 'Golpea a TODOS en los 4 cuadros pegados a sus lados (norte, este, sur y oeste; aliados también). Las diagonales no reciben el golpe.' },
    linea: { tipo: 'linea', nombre: 'En línea recta', icono: '➤',
      desc: 'El golpe viaja en línea recta en la dirección elegida y alcanza a TODOS los alineados dentro de su alcance (aliados también).' },
    areaCura: { tipo: 'areaCura', nombre: 'Canto que recorre la arena', icono: '✚',
      desc: 'El canto de flores llega a todos los aliados heridos de su casa, estén donde estén en la arena (incluida ella).' }
  };
  // Ataque base con patrón: fuego, mariposa, espejo y canto. Los
  // demás golpean a un solo objetivo con su base; su área está en
  // el especial.
  var PATRON_POR_CLASE = {
    caballero: ['uno', 0], arquero: ['uno', 0], mago: ['cruz', 10],
    clerigo: ['areaCura', 0], golem: ['uno', 0], asesino: ['lados4', 9],
    piromante: ['cruz', 8], encantadora: ['uno', 0], dragon: ['uno', 0],
    bruja: ['linea', 24], golemhielo: ['uno', 0], jinete: ['uno', 0],
    torrebarrera: ['uno', 0], torrerayo: ['uno', 0],
    dragontirano: ['uno', 0], furgon: ['uno', 0], espiritu: ['uno', 0],
    golemlodo: ['uno', 0], golememboscada: ['uno', 0]
  };
  // Patrón del especial: temblor y lodo alrededor, muro y descarga
  // de los altares, nube del chaneque y tormenta de Tláloc en cruz,
  // aliento y espinas en línea, tiro largo del águila.
  var PATRON_ESPECIAL_POR_CLASE = {
    caballero: 'uno', arquero: 'linea', mago: 'cruz', clerigo: 'areaCura',
    golem: 'alrededor', asesino: 'lados4', piromante: 'cruz',
    encantadora: 'uno', dragon: 'linea', bruja: 'linea',
    golemhielo: 'cruz', jinete: 'uno', torrebarrera: 'alrededor',
    torrerayo: 'cruz', dragontirano: 'uno', furgon: 'uno',
    espiritu: 'cruz', golemlodo: 'alrededor', golememboscada: 'uno'
  };
  // Descripción EXACTA del ataque base y del especial de cada pieza
  // (lo que se lee en su ficha). Números = los de la lógica.
  var ATAQUES = {
    caballero: ['Macuahuitl y escudo: Poder 22 cuerpo a cuerpo (alcance 1) a un solo objetivo. De frente su escudo suma +20 de Armadura.',
      'Zarpazo del jaguar: Poder 30 cuerpo a cuerpo a un solo objetivo.'],
    arquero: ['Flecha de tiro largo: Poder 18 a distancia (alcance 4) a un solo objetivo.',
      'Tiro largo del sol: flecha en línea recta hasta alcance 5, Poder 24 a un solo objetivo alineado.'],
    mago: ['Espejo de obsidiana: Poder 20 (alcance 2) al objetivo y Poder 10 a TODOS en los 4 lados de la cruz de 5 (aliados también).',
      'Espejo humeante: Poder 22 al objetivo (alcance 2) y Poder 10 a TODOS en los 4 lados de la cruz de 5 (aliados también).'],
    clerigo: ['Canto de flores sin daño directo: cura 6 de vida a todos los aliados heridos de su casa, estén donde estén en la arena (incluida ella).',
      'Misa de flores: cura 10 de vida a todos los aliados heridos de su casa, estén donde estén en la arena (incluida ella).'],
    golem: ['Puños de piedra: Poder 18 cuerpo a cuerpo (alcance 1) a un solo objetivo. Aliados pegados a él: +15 de Armadura.',
      'Temblor de la tierra: Poder 12 a TODOS en los 8 cuadros que lo rodean (aliados también).'],
    asesino: ['Cuchillos gemelos: Poder 18 cuerpo a cuerpo al objetivo y Poder 9 a TODOS los demás en los 4 cuadros pegados a sus lados (aliados también; las diagonales no).',
      'Ataque múltiple de obsidiana: Poder 14 a TODOS en los 4 cuadros pegados a sus lados (aliados también; las diagonales no). Con menos de 4 de vida gana la habilidad de explotar: 99 sin armadura a TODOS los de su alrededor (los 8 cuadros que la rodean, aliados también) y ella cae.'],
    piromante: ['Fuego turquesa en cruz de 5 cuadros: Poder 15 (alcance 3) al cuadro elegido y Poder 8 a TODOS en sus 4 lados (aliados también). Contra unidades ligeras casi todo su Poder pasa.',
      'Brasero turquesa en cruz de 5 cuadros: Poder 15 (alcance 3) al objetivo y a TODOS en sus 4 lados (aliados también).'],
    encantadora: ['Canto que potencia, sin daño directo: un aliado a alcance 3 gana +6 Poder y +10 Armadura.',
      'Canto que recupera el turno: un aliado a alcance 3 recupera su turno (sin recuperación ni parálisis, su habilidad 1 turno antes) y gana +4 Poder y +10 Armadura.'],
    dragon: ['Aliento corto: Poder 24 (alcance 2) a un solo objetivo. Vuela sobre unidades y obstáculos.',
      'Aliento de viento en línea recta: Poder 28 a TODOS los alineados hasta 3 casillas (aliados también).'],
    bruja: ['Espinas negras en línea recta: Poder 24 a TODOS en los 4 cuadros en línea en la dirección elegida (aliados también) y los envenena (5 por turno, 2 turnos). Solo pega alineada: en diagonal no alcanza.',
      'Espinas negras del Mictlán en línea recta: Poder 14 y veneno (5 por turno, 2 turnos) a TODOS los alineados hasta 4 casillas (aliados también).'],
    golemhielo: ['Congela sin daño directo: un enemigo a alcance 2 queda congelado, pierde su próximo turno y se mueve menos.',
      'Tormenta de Tláloc en cruz de 5 cuadros: congela a alcance 2 a TODOS en la cruz (aliados también); pierden su próximo turno. Sin daño directo.'],
    jinete: ['Macuahuitl sobre su xolo: Poder 19 cuerpo a cuerpo (alcance 1) a un solo objetivo.',
      'Carga del xolo: se lanza junto a un enemigo a distancia 2 a 4 y le golpea con Poder 25 a ese solo objetivo.'],
    torrebarrera: ['Bloquea sin daño directo: refuerza a los aliados pegados con +20 de Armadura extra. No se mueve; bloquea avance y visión y los aliados pegados ya ganan +20 de Armadura.',
      'Muro de jade alrededor: aliados en los 8 cuadros que la rodean +30 de Armadura y enemigos en esos cuadros quedan ralentizados. Sin daño directo.'],
    torrerayo: ['Rayo de Ehécatl: Poder 30 de daño verdadero a distancia (alcance 4) a un solo objetivo. No se puede bloquear: entra completo, la armadura no lo reduce. No se mueve.',
      'Descarga del cielo en cruz de 5 cuadros: Poder 30 de daño verdadero (alcance 4) al objetivo y Poder 15 verdadero a TODOS en sus 4 lados (aliados también). No se puede bloquear.'],
    dragontirano: ['Fauces primordiales: Poder 28 cuerpo a cuerpo (alcance 1) a un solo objetivo.',
      'Mordida primordial: Poder 34 cuerpo a cuerpo a un solo objetivo y veneno (5 por turno, 2 turnos).'],
    furgon: ['Embestida de carga: Poder 16 cuerpo a cuerpo (alcance 1) a un solo objetivo.',
      'Carga pesada: se lanza junto a un enemigo a distancia 2 a 4 y le golpea con Poder 22 a ese solo objetivo.'],
    espiritu: ['Humo venenoso: Poder 12 (alcance 2) a un solo objetivo y lo envenena (5 por turno, 2 turnos).',
      'Nube venenosa en cruz de 5 cuadros: Poder 8 (alcance 3) y veneno a TODOS en la cruz de 5 (aliados también).'],
    golemlodo: ['Puños de lodo: Poder 20 cuerpo a cuerpo (alcance 1) a un solo objetivo.',
      'Lodo que atrapa alrededor: Poder 12 a TODOS en los 8 cuadros que lo rodean (aliados también) y quedan ralentizados (se mueven 2 menos).'],
    golememboscada: ['Cuchillas de obsidiana: Poder 20 cuerpo a cuerpo (alcance 1) a un solo objetivo.',
      'Emboscada de obsidiana: aparece junto a un enemigo a distancia 2 a 5 y le golpea con Poder 27 a ese solo objetivo.']
  };
  TODAS.forEach(function (t) {
    var def = PATRON_POR_CLASE[t] || ['uno', 0];
    CLASSES[t].patronArea = def[0];
    CLASSES[t].danoArea = def[1];
    CLASSES[t].patronEspecial = PATRON_ESPECIAL_POR_CLASE[t] || 'uno';
    CLASSES[t].ataqueBase = (ATAQUES[t] || ['', ''])[0];
    CLASSES[t].ataqueEspecial = (ATAQUES[t] || ['', ''])[1];
  });
  function patronArea(tipo) {
    var cl = CLASSES[tipo];
    var base = PATRONES_AREA[cl ? cl.patronArea : 'uno'] || PATRONES_AREA.uno;
    return { tipo: base.tipo, nombre: base.nombre, icono: base.icono,
      desc: base.desc, danoExtra: cl ? (cl.danoArea || 0) : 0 };
  }
  var ALCANCE_ESPECIAL = { arquero: 5, dragon: 3, bruja: 4, espiritu: 3,
    jinete: 4, furgon: 4, golememboscada: 5 };
  function alcanceEspecial(tipo) {
    return ALCANCE_ESPECIAL[tipo] || (CLASSES[tipo] ? CLASSES[tipo].alcance : 0);
  }
  function patronEspecial(tipo) {
    var cl = CLASSES[tipo];
    var base = PATRONES_AREA[cl ? cl.patronEspecial : 'uno'] ||
      PATRONES_AREA.uno;
    return { tipo: base.tipo, nombre: base.nombre, icono: base.icono,
      desc: base.desc, danoExtra: 0 };
  }
  // Texto exacto para la ficha: ataque base + especial + patrones.
  function descripcionAtaque(tipo) {
    var cl = CLASSES[tipo];
    if (!cl) return null;
    return { base: cl.ataqueBase, especial: cl.ataqueEspecial,
      patronBase: patronArea(tipo), patronEspecial: patronEspecial(tipo),
      habilidad: cl.habilidad.nombre,
      enfriamiento: cl.habilidad.enfriamiento,
      poder: cl.poder, armadura: cl.armadura,
      poderHabilidad: cl.poderHabilidad,
      enfriamientoAtaque: cl.enfriamientoAtaque,
      sinDanoDirecto: !!cl.sinDanoDirecto, formula: FORMULA_DANO,
      danoVerdadero: !!cl.danoVerdadero,
      danoVsCaballero: cl.danoVerdadero ? cl.poder
        : danoFormula(cl.poder, 0, CLASSES.caballero.armadura, 0),
      danoVsGolem: cl.danoVerdadero ? cl.poder
        : danoFormula(cl.poder, 0, CLASSES.golem.armadura, 0) };
  }

  // Límites por campeón según su poder: cada casa convoca
  // en partida normal (10) y reducidos en rápida (6).
  var LIMITES = {};
  TODAS.forEach(function (t) {
    LIMITES[t] = { normal: CLASSES[t].limite, rapida: CLASSES[t].limiteRapida };
  });
  function limiteClase(tipo, tamano) {
    if (!CLASSES[tipo]) return 0;
    return (tamano && tamano <= 6) ? CLASSES[tipo].limiteRapida : CLASSES[tipo].limite;
  }
  function conteoEquipo(equipo) {
    var conteo = {};
    (equipo || []).forEach(function (t) { conteo[t] = (conteo[t] || 0) + 1; });
    return conteo;
  }
  // null si el equipo es válido; si no, el motivo en español.
  function errorEquipo(equipo, tamano) {
    tamano = tamano || TAMANO_EQUIPO;
    if (!Array.isArray(equipo) || equipo.length !== tamano) {
      return 'El equipo debe tener ' + tamano + ' piezas.';
    }
    var desconocida = equipo.filter(function (t) { return !CLASSES[t]; })[0];
    if (desconocida) return 'Pieza no conocida: ' + desconocida + '.';
    var conteo = conteoEquipo(equipo);
    var excedida = TODAS.filter(function (t) {
      return (conteo[t] || 0) > limiteClase(t, tamano);
    })[0];
    if (excedida) {
      var max = limiteClase(excedida, tamano);
      return 'Máximo ' + max + (max === 1 ? ' ' : ' piezas de ') + CLASSES[excedida].nombre +
        ' por equipo: llevas ' + conteo[excedida] + '/' + max +
        '. Quita ' + (conteo[excedida] - max) + ' y elige otra pieza.';
    }
    return null;
  }
  function equipoValido(equipo, tamano) { return errorEquipo(equipo, tamano) === null; }
  // 8.2 (Luis): formacion como el original. Enfrente va la bandeja
  // completa de piezas disponibles y cada pieza repetida aparece
  // tantas veces como su limite permite (Jaguar x3, Aguila x2, las
  // unicas x1): arrastrar una copia al tablero la consume de la
  // bandeja, asi nunca se pueden colocar mas de las permitidas.
  function bandejaFormacion(tamano) {
    var bandeja = [];
    TODAS.forEach(function (t) {
      for (var i = 0; i < limiteClase(t, tamano); i++) bandeja.push(t);
    });
    return bandeja;
  }
  // null si esa pieza todavia puede entrar a la formacion; si no,
  // el motivo. colocadas = tipos ya puestos en el tablero.
  function errorColocarFormacion(colocadas, tipo, tamano) {
    tamano = tamano || TAMANO_EQUIPO;
    if (!CLASSES[tipo]) return 'Pieza no conocida: ' + tipo + '.';
    colocadas = colocadas || [];
    var n = conteoEquipo(colocadas)[tipo] || 0;
    var max = limiteClase(tipo, tamano);
    if (n >= max) {
      return 'Maximo ' + max + ' ' + CLASSES[tipo].nombre +
        ' por equipo: ya colocaste ' + n + '/' + max + '.';
    }
    if (colocadas.length >= tamano) {
      return 'Tu equipo ya tiene ' + tamano + '/' + tamano +
        ' piezas: quita una para poner otra.';
    }
    return null;
  }
  // Ajusta un equipo guardado/preset a los límites actuales: conserva las
  // piezas permitidas dentro del límite y rellena con clases disponibles.
  function ajustarEquipo(equipo, tamano, permitida) {
    tamano = tamano || TAMANO_EQUIPO;
    permitida = permitida || function () { return true; };
    var resultado = [], conteo = {};
    (equipo || []).forEach(function (t) {
      if (resultado.length < tamano && CLASSES[t] && permitida(t) &&
          (conteo[t] || 0) < limiteClase(t, tamano)) {
        resultado.push(t); conteo[t] = (conteo[t] || 0) + 1;
      }
    });
    TODAS.forEach(function (t) {
      while (resultado.length < tamano && permitida(t) &&
             (conteo[t] || 0) < limiteClase(t, tamano)) {
        resultado.push(t); conteo[t] = (conteo[t] || 0) + 1;
      }
    });
    return resultado;
  }
  // Zona de despliegue: mitad recta de lado a lado (v5.2, pedido de
  // Luis: «la mitad es de lado a lado, no esquineado») dentro de la
  // forma del tlachco 7-9-11x7-9-7. Cada jugador despliega en
  // sus filas completas: equipo 0 en la mitad inferior (filas
  // y = 6..10: 11+11+11+9+7 = 49 casillas) y equipo 1 en la mitad
  // superior (filas y = 0..4: 7+9+11+11+11 = 49 casillas). La fila
  // central y === 5 (11 casillas) queda libre como separación.
  function enZona(team, x, y) {
    if (!enTablero(x, y)) return false;
    return team === 0 ? y > 5 : y < 5;
  }
  // Casilla válida para desplegar: en tu mitad, jugable y sin torre
  // (nadie empieza la partida encima de una torre capturable).
  function casillaDespliegue(team, mapa, x, y) {
    return enZona(team, x, y) && esJugable(mapa, x, y) && !torreEn(mapa, x, y);
  }
  // ---- Los dos tlachcos de la arena ----
  // La forma de 109 casillas es la del Tlachco de Obsidiana en
  // todos los modos. Lago de Texcoco: las 109 casillas abiertas.
  // Cerro de la Estrella: rocas y columnas que bloquean movimiento
  // y visión, con 3 altares capturables: ocuparlos da +1 alcance,
  // +2 daño a la unidad encima y 1 punto por altar al inicio de
  // tu turno.
  var MAPAS = {
    abierto: { id: 'abierto', nombre: 'Lago de Texcoco', icono: '🌊',
      desc: 'El Tlachco de Obsidiana sobre el lago: 109 casillas abiertas, sin obstáculos.',
      recortadas: [], obstaculos: [], torres: [] },
    obstaculos: { id: 'obstaculos', nombre: 'Cerro de la Estrella', icono: '⛰',
      desc: 'Rocas y columnas del cerro que bloquean movimiento y visión. Captura los 3 altares: +1 alcance, +2 daño y puntos.',
      recortadas: [],
      obstaculos: [
        { x: 3, y: 4, tipo: 'roca' }, { x: 7, y: 6, tipo: 'roca' },
        { x: 7, y: 4, tipo: 'columna' }, { x: 3, y: 6, tipo: 'columna' },
        { x: 4, y: 5, tipo: 'roca' }, { x: 6, y: 5, tipo: 'roca' }
      ],
      torres: [{ x: 5, y: 2 }, { x: 5, y: 5 }, { x: 5, y: 8 }] }
  };
  var ORDEN_MAPAS = ['abierto', 'obstaculos'];
  function mapaValido(id) { return MAPAS[id] ? id : 'abierto'; }
  function datosMapa(mapaOEstado) {
    if (!mapaOEstado) return MAPAS.abierto;
    if (typeof mapaOEstado === 'string') return MAPAS[mapaValido(mapaOEstado)];
    return MAPAS[mapaValido(mapaOEstado.mapa)];
  }
  function esRecortada(mapaOEstado, x, y) {
    // Fuera de la forma del tlachco no hay casilla, en ningún mapa.
    if (!enTablero(x, y)) return true;
    return datosMapa(mapaOEstado).recortadas.some(function (c) {
      return c[0] === x && c[1] === y;
    });
  }
  function obstaculoEn(mapaOEstado, x, y) {
    var lista = (mapaOEstado && mapaOEstado.obstaculos) ||
      datosMapa(mapaOEstado).obstaculos;
    for (var i = 0; i < lista.length; i++) {
      if (lista[i].x === x && lista[i].y === y) return lista[i];
    }
    return null;
  }
  function esJugable(mapaOEstado, x, y) {
    return enTablero(x, y) &&
      !esRecortada(mapaOEstado, x, y) && !obstaculoEn(mapaOEstado, x, y);
  }
  function casillasJugables(mapa) {
    var n = 0;
    for (var y = 0; y < BOARD; y++) for (var x = 0; x < BOARD; x++) {
      if (esJugable(mapa, x, y)) n++;
    }
    return n;
  }
  // Casillas jugables por fila (y = 0..10). En el tlachco debe
  // dar exactamente [7,9,11,11,11,11,11,11,11,9,7].
  function conteoPorFila(mapa) {
    var filas = [];
    for (var y = 0; y < BOARD; y++) {
      var n = 0;
      for (var x = 0; x < BOARD; x++) if (esJugable(mapa, x, y)) n++;
      filas.push(n);
    }
    return filas;
  }
  function torreEn(state, x, y) {
    var lista = (state && state.torres) || datosMapa(state).torres;
    for (var i = 0; i < lista.length; i++) {
      if (lista[i].x === x && lista[i].y === y) return lista[i];
    }
    return null;
  }
  function enTorre(state, u) { return !!(u && torreEn(state, u.x, u.y)); }
  // Línea de visión entre centros (supercover): un obstáculo en una
  // casilla intermedia bloquea arqueros/magos. Las unidades y las torres
  // no bloquean.
  function lineaVision(state, a, b) {
    var pasos = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y)) * 4;
    if (!pasos) return true;
    var anterior = null;
    for (var i = 1; i < pasos; i++) {
      var x = Math.round(a.x + (b.x - a.x) * i / pasos);
      var y = Math.round(a.y + (b.y - a.y) * i / pasos);
      var k = x + ',' + y;
      if (k === anterior) continue;
      anterior = k;
      if ((x === a.x && y === a.y) || (x === b.x && y === b.y)) continue;
      if (obstaculoEn(state, x, y)) return false;
      var ward = state.units && enCasilla(state, x, y);
      if (ward && ward.tipo === 'torrebarrera') return false;
    }
    return true;
  }
  function capturarTorre(state, u) {
    var t = torreEn(state, u.x, u.y);
    if (!t || !state.torres) return;
    if (t.team !== u.team) {
      t.team = u.team;
      state.log.push('🗼 ' + etiqueta(u) + ' captura la torre (' + t.x + ',' + t.y +
        ') para el equipo ' + nombreEquipo(u.team) +
        ': +1 alcance y +2 daño mientras esté encima.');
    }
  }
  function despliegueValido(equipo, despliegue, team, tamano, mapa) {
    tamano = tamano || (equipo && equipo.length) || TAMANO_EQUIPO;
    if (!equipoValido(equipo, tamano) || !Array.isArray(despliegue) ||
        despliegue.length !== tamano) return false;
    var conteoEquipoD = conteoEquipo(equipo), conteoDesp = {}, celdas = {};
    var ok = despliegue.every(function (p) {
      if (!p || !CLASSES[p.tipo]) return false;
      conteoDesp[p.tipo] = (conteoDesp[p.tipo] || 0) + 1;
      if (conteoDesp[p.tipo] > (conteoEquipoD[p.tipo] || 0)) return false;
      if (!Number.isInteger(p.x) || !Number.isInteger(p.y) ||
          !casillaDespliegue(team, mapa, p.x, p.y)) return false;
      var k = p.x + ',' + p.y;
      if (celdas[k]) return false;
      if (p.facing !== undefined && [0, 1, 2, 3].indexOf(p.facing) < 0) return false;
      celdas[k] = 1;
      return true;
    });
    return ok && TODAS.every(function (t) {
      return (conteoDesp[t] || 0) === (conteoEquipoD[t] || 0);
    });
  }
  // Acomodo previo por roles: tanques y cuerpo a cuerpo al frente,
  // daño a distancia en medio y curación/arqueros atrás. Las casillas
  // van de la fila más cercana al rival a la más protegida.
  // Casillas de formación del equipo 0, repartidas de lado a lado en
  // su mitad recta (filas y = 6..10, todas las columnas): frente en
  // y = 6 (pegado a la fila central) y retaguardia en y = 9..10.
  // Evitan las torres (5,8) y los obstáculos de la mitad inferior.
  // El equipo 1 usa el espejo girado 180° (x,y -> 10-x,10-y).
  var SLOTS_FORMACION = {
    equilibrada: {
      10: [[4,6],[6,6],[5,7],[2,7],[8,7],[3,8],[7,8],[4,9],[6,9],[5,10]],
      6:  [[4,6],[6,6],[3,8],[7,8],[4,9],[5,10]]
    },
    defensiva: {
      10: [[4,7],[6,7],[3,8],[7,8],[2,9],[4,9],[6,9],[8,9],[4,10],[6,10]],
      6:  [[4,7],[6,7],[3,9],[7,9],[4,10],[6,10]]
    },
    ofensiva: {
      10: [[1,6],[4,6],[6,6],[9,6],[2,7],[5,7],[8,7],[3,8],[7,8],[5,9]],
      6:  [[2,6],[5,6],[8,6],[3,7],[7,7],[5,9]]
    }
  };
  var PRIORIDAD_FORMACION = {
    equilibrada: { golem:0, golemhielo:1, dragon:2, caballero:3, jinete:4,
      asesino:5, mago:6, piromante:7, encantadora:8, bruja:9, arquero:10,
      clerigo:11, torrebarrera:12, torrerayo:13, golemlodo:6, golememboscada:5,
      dragontirano:2, furgon:4, espiritu:8 },
    defensiva: { golem:0, golemhielo:1, caballero:2, dragon:3, jinete:4,
      asesino:5, mago:6, piromante:7, encantadora:8, bruja:9, arquero:10,
      clerigo:11, torrebarrera:3, torrerayo:10, golemlodo:3, golememboscada:6,
      dragontirano:4, furgon:5, espiritu:9 },
    ofensiva: { jinete:0, asesino:1, dragon:2, caballero:3, golemhielo:4,
      golem:5, mago:6, piromante:7, encantadora:8, bruja:9, arquero:10,
      clerigo:11, torrebarrera:12, torrerayo:9, golemlodo:7, golememboscada:1,
      dragontirano:2, furgon:3, espiritu:6 }
  };
  function formacion(nombre, equipo, team, mapa) {
    nombre = SLOTS_FORMACION[nombre] ? nombre : 'equilibrada';
    equipo = equipo || [];
    var porTamano = SLOTS_FORMACION[nombre];
    var slots = porTamano[equipo.length] || porTamano[10];
    var prioridad = PRIORIDAD_FORMACION[nombre];
    // Ordena índices, no tipos: el resultado queda alineado con el equipo
    // elegido, para que cada pieza individual reciba su propia casilla.
    var indices = equipo.map(function (tipo, i) { return i; });
    indices.sort(function (a, b) {
      var pa = prioridad[equipo[a]], pb = prioridad[equipo[b]];
      if (pa !== pb) return pa - pb;
      return CLASSES[equipo[b]].vida - CLASSES[equipo[a]].vida || a - b;
    });
    var resultado = new Array(equipo.length), usadasF = {};
    indices.forEach(function (indice, orden) {
      var p = slots[orden % slots.length];
      var x = team === 0 ? p[0] : BOARD - 1 - p[0];
      var y = team === 0 ? p[1] : BOARD - 1 - p[1];
      if (!casillaDespliegue(team, mapa, x, y) || usadasF[x + ',' + y]) {
        // Casilla recortada u ocupada: la libre jugable de la zona más cercana.
        var libres = [];
        for (var yy = 0; yy < BOARD; yy++) for (var xx = 0; xx < BOARD; xx++) {
          if (casillaDespliegue(team, mapa, xx, yy) && !usadasF[xx + ',' + yy]) {
            libres.push({ x: xx, y: yy,
              d: Math.abs(xx - x) + Math.abs(yy - y) });
          }
        }
        libres.sort(function (a, b) { return a.d - b.d; });
        if (libres.length) { x = libres[0].x; y = libres[0].y; }
      }
      usadasF[x + ',' + y] = 1;
      resultado[indice] = { tipo: equipo[indice], x: x, y: y,
        facing: team === 0 ? 0 : 2 };
    });
    return resultado;
  }
  function despliegueAleatorio(equipo, team, semilla, mapa) {
    var rng = semilla || Math.floor(Math.random() * 1e9);
    function rnd() { rng = (rng * 1103515245 + 12345) % 2147483648; return rng / 2147483648; }
    var celdas = [];
    for (var y = 0; y < BOARD; y++) for (var x = 0; x < BOARD; x++) {
      if (casillaDespliegue(team, mapa, x, y)) celdas.push({ x: x, y: y });
    }
    for (var i = celdas.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = celdas[i]; celdas[i] = celdas[j]; celdas[j] = t;
    }
    return equipo.map(function (tipo, i) {
      return { tipo: tipo, x: celdas[i].x, y: celdas[i].y, facing: team === 0 ? 0 : 2 };
    });
  }

  // 8.9 (Luis): sin pantalla Tu equipo se entra directo a la
  // formación, también en línea antes de crear/unirse a la sala.
  // En Buscar partida el servidor puede asignarte el equipo rojo
  // aunque acomodaste como azul: tu formación se espeja girada
  // 180° (x,y -> 10-x,10-y, frente al contrario) y queda válida
  // en la otra mitad, igual que las formaciones del equipo 1.
  function espejarDespliegue(despliegue) {
    return (despliegue || []).map(function (p) {
      return { tipo: p.tipo, x: BOARD - 1 - p.x, y: BOARD - 1 - p.y,
        facing: [0, 1, 2, 3].indexOf(p.facing) >= 0 ? (p.facing + 2) % 4 : 2 };
    });
  }

  // Aplica una formación guardada (quizá de una versión anterior, con
  // piezas repetidas sobre el límite o casillas inválidas) al equipo
  // actual sin romper: conserva posiciones válidas por orden y rellena
  // el resto con la formación equilibrada.
  function ajustarFormacion(guardada, equipo, team, tamano, mapa) {
    tamano = tamano || (equipo && equipo.length) || TAMANO_EQUIPO;
    var base = formacion('equilibrada', equipo, team, mapa);
    if (!Array.isArray(guardada)) return base;
    var usadas = {}, resultado = [];
    equipo.forEach(function (tipo, i) {
      var p = guardada[i];
      if (p && Number.isInteger(p.x) && Number.isInteger(p.y) &&
          casillaDespliegue(team, mapa, p.x, p.y) && !usadas[p.x + ',' + p.y]) {
        usadas[p.x + ',' + p.y] = 1;
        resultado.push({ tipo: tipo, x: p.x, y: p.y,
          facing: [0, 1, 2, 3].indexOf(p.facing) >= 0 ? p.facing : (team === 0 ? 0 : 2) });
      } else {
        resultado.push(null);
      }
    });
    resultado.forEach(function (p, i) {
      if (p) return;
      var libre = base.filter(function (b) { return !usadas[b.x + ',' + b.y]; })[0] ||
        despliegueAleatorio(equipo, team, 42, mapa).filter(function (b) {
          return !usadas[b.x + ',' + b.y];
        })[0];
      usadas[libre.x + ',' + libre.y] = 1;
      resultado[i] = { tipo: equipo[i], x: libre.x, y: libre.y, facing: libre.facing };
    });
    return resultado;
  }

  function crearPartida(equipos, despliegues, semilla, opciones) {
    opciones = opciones || {};
    var tamano = opciones.tamano || TAMANO_EQUIPO;
    if (!equipos || !equipoValido(equipos[0], tamano) || !equipoValido(equipos[1], tamano)) {
      equipos = [EQUIPO_CLASICO.slice(0, tamano), EQUIPO_CLASICO.slice(0, tamano)];
    }
    var mapa = mapaValido(opciones.mapa);
    var units = [];
    [0, 1].forEach(function (team) {
      var desp = despliegues && despliegueValido(equipos[team], despliegues[team], team, tamano, mapa)
        ? despliegues[team] : formacion('equilibrada', equipos[team], team, mapa);
      var totales = conteoEquipo(equipos[team]), vistos = {};
      desp.forEach(function (p) {
        vistos[p.tipo] = (vistos[p.tipo] || 0) + 1;
        units.push({
          id: team + '-' + p.tipo + '-' + vistos[p.tipo],
          numero: vistos[p.tipo], repetida: totales[p.tipo] > 1,
          team: team, tipo: p.tipo, x: p.x, y: p.y,
          facing: p.facing === undefined ? (team === 0 ? 0 : 2) : p.facing,
          hp: CLASSES[p.tipo].vida, maxHp: CLASSES[p.tipo].vida, vivo: true,
          enfriamiento: 0, enfriamientoRecien: false,
          veneno: 0, ralentizado: false,
          recuperacion: 0, recuperacionRecien: false, paralizado: 0,
          bonoPoder: 0, bonoArmadura: 0, turnosBono: 0
        });
      });
    });
    var state = {
      board: BOARD, mapa: mapa,
      obstaculos: MAPAS[mapa].obstaculos.map(function (o) {
        return { x: o.x, y: o.y, tipo: o.tipo };
      }),
      torres: MAPAS[mapa].torres.map(function (t) {
        return { x: t.x, y: t.y, team: null };
      }),
      puntosTorres: [0, 0],
      units: units, turn: 0, turnNumber: 1, tamano: tamano,
      limiteTurnos: opciones.limiteTurnos || 80,
      movedUnitId: null, attackedUnitId: null, defensaPendienteId: null, undo: null, winner: null, repeticiones: {},
      pasesSeguidos: 0, primerEquipoPase: null,
      rng: (semilla || Math.floor(Math.random() * 2147483646) + 1) >>> 0,
      log: []
    };
    // Primer jugador: lo decide el destino, al azar, o fijo si se pide
    state.turn = opciones.primerJugador === 'azar'
      ? (tirar(state) < 0.5 ? 0 : 1)
      : (opciones.primerJugador === 1 ? 1 : 0);
    state.primerJugador = state.turn;
    state.log.push('🗺 Mapa: ' + MAPAS[mapa].nombre + ' (' +
      casillasJugables(mapa) + ' casillas jugables).');
    if (state.torres.length) {
      state.log.push('🗼 Hay ' + state.torres.length + ' torres: ocúpalas para ' +
        'capturarlas (+1 alcance, +4 Poder y 1 punto por torre en tu turno).');
    }
    state.log.push('🎲 Primer turno para el equipo ' + nombreEquipo(state.turn) +
      '. ¡Comienza la batalla!');
    registrarRepeticion(state);
    return state;
  }
  function tirar(state) { // mulberry32 determinista (sincroniza cliente/servidor)
    state.rng = (state.rng + 0x6D2B79F5) >>> 0;
    var t = state.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function unidad(state, id) {
    for (var i = 0; i < state.units.length; i++) if (state.units[i].id === id) return state.units[i];
    return null;
  }
  function enCasilla(state, x, y) {
    for (var i = 0; i < state.units.length; i++) {
      var u = state.units[i];
      if (u.vivo && u.x === x && u.y === y) return u;
    }
    return null;
  }
  function distancia(a, b) { return Math.abs(a.x - b.x) + Math.abs(a.y - b.y); }
  function nombreEquipo(t) { return t === 0 ? 'azul' : 'rojo'; }
  function etiqueta(u) {
    return CLASSES[u.tipo].nombre + (u.repetida ? ' #' + u.numero : '') +
      ' ' + nombreEquipo(u.team);
  }
  function listaParaActuar(u) { return u.vivo && u.recuperacion <= 0 && u.paralizado <= 0; }
  // 8.14 (Luis): indicador de enfriamiento de habilidad y de
  // personaje en espera de turno. Una sola fuente para la app:
  // esperaTurnos = turnos de su casa que le faltan para volver a
  // actuar (recuperacion; si esta paralizado, tambien espera),
  // habilidadEnfriamiento = turnos que faltan para repetir su
  // habilidad especial (0 = lista).
  function indicadoresTurno(u) {
    if (!u || !u.vivo) return { vivo: false, listo: false,
      enEspera: false, esperaTurnos: 0, paralizado: 0,
      habilidadEnfriamiento: 0, habilidadLista: false };
    var espera = Math.max(0, u.recuperacion || 0);
    var paralizado = Math.max(0, u.paralizado || 0);
    var enf = Math.max(0, u.enfriamiento || 0);
    return { vivo: true, listo: listaParaActuar(u),
      enEspera: espera > 0 || paralizado > 0,
      esperaTurnos: espera, paralizado: paralizado,
      habilidadEnfriamiento: enf, habilidadLista: enf <= 0 };
  }
  // 8.1 (Luis): las torres/altares no se mueven; no tienen fase de
  // movimiento. Al atacar o usar su habilidad van directo a defensa.
  function esInmovil(u) {
    return !!(u && CLASSES[u.tipo] &&
      (CLASSES[u.tipo].inmovil || CLASSES[u.tipo].movimiento <= 0));
  }
  function activacionCompleta(state, u) {
    return state.movedUnitId === u.id || esInmovil(u);
  }

  // Posición del atacante respecto al frente del objetivo
  function posicionAtaque(atacante, objetivo) {
    var dx = Math.sign(atacante.x - objetivo.x), dy = Math.sign(atacante.y - objetivo.y);
    var frente = DIRS[objetivo.facing];
    if (dx === frente.x && dy === frente.y) return 'frente';
    if (dx === -frente.x && dy === -frente.y) return 'espalda';
    return 'flanco';
  }
  // v6.5 (Luis): el sanador curaba a TODOS los aliados, no
  // importaba dónde estuvieran. La cura base y la Misa de flores
  // alcanzan a todos los aliados heridos del tablero, sin límite
  // de distancia y sin que los obstáculos la bloqueen, incluida la
  // propia Ticitl. Solo cuentan los aliados vivos y heridos; los
  // enemigos y los aliados sanos no se curan. Por eso las
  // cantidades bajan de 8/14 (área alcance 2) a 6/10 (global).
  function aliadosCuraGlobal(state, u) {
    if (!CLASSES[u.tipo].cura) return [];
    return state.units.filter(function (o) {
      return o.vivo && o.team === u.team && o.hp < o.maxHp;
    });
  }
  // Nombre anterior, conservado como alias para cliente/pruebas.
  function aliadosEnAreaCura(state, u) { return aliadosCuraGlobal(state, u); }
  function curarATodos(state, u, cantidad, nota) {
    var curados = aliadosCuraGlobal(state, u).map(function (o) {
      var curado = Math.min(cantidad, o.maxHp - o.hp);
      o.hp += curado;
      state.log.push('✚ ' + etiqueta(u) + ' cura ' + curado + ' a ' +
        etiqueta(o) + (nota ? ' (' + nota + ')' : '') + '.');
      return { id: o.id, curado: curado };
    });
    if (curados.length) {
      state.log.push('✚ ' + etiqueta(u) + ' curó a ' + curados.length +
        ' aliado(s) en todo el tablero.');
    }
    return curados;
  }
  // ---- Ley del Tonalli: bonos y cálculo exacto ----
  function bonosPoder(state, u) {
    return (enTorre(state, u) ? 4 : 0) + (u.bonoPoder || 0);
  }
  function bonosArmadura(state, atacante, objetivo) {
    var pos = posicionAtaque(atacante, objetivo);
    var frente = pos === 'frente'
      ? (objetivo.tipo === 'caballero' ? 20 : 10)
      : (pos === 'espalda' ? -10 : 0);
    var piedra = 0, barrera = 0;
    (state.units || []).forEach(function (o) {
      if (!o.vivo || o.team !== objetivo.team || o.id === objetivo.id) return;
      if (Math.abs(o.x - objetivo.x) > 1 ||
          Math.abs(o.y - objetivo.y) > 1) return;
      if (o.tipo === 'golem') piedra = 15; // el Guardián de Piedra protege a los pegados
      if (o.tipo === 'torrebarrera') barrera = 20; // el Altar de Barrera protege a los pegados
    });
    var propio = objetivo.bonoArmadura || 0;
    return { posicion: pos, frente: frente, piedra: piedra,
      barrera: barrera, propio: propio,
      total: frente + piedra + barrera + propio };
  }
  // 8.12 (Luis): hay daño verdadero que no se puede bloquear,
  // como el rayo del Altar del Relámpago: entra completo
  // (Poder + Bonos), sin que la Armadura, el frente, el Guardián
  // de Piedra ni el Altar de Barrera lo reduzcan. Aplica a su
  // ataque base, su especial en cruz, su salpicadura a casilla
  // vacía. Tampoco se puede bloquear por orientación.
  function esDanoVerdadero(atacante) {
    return !!(atacante && CLASSES[atacante.tipo] &&
      CLASSES[atacante.tipo].danoVerdadero);
  }
  // 8.47: bloqueo por orientación (frontal/lateral/espalda).
  function probabilidadBloqueo(atacante, objetivo) {
    if (!atacante || !objetivo || esDanoVerdadero(atacante)) return 0;
    if (!CLASSES[atacante.tipo] ||
        CLASSES[atacante.tipo].tipoAtaque !== 'fisico') return 0;
    var base = (CLASSES[objetivo.tipo] &&
      CLASSES[objetivo.tipo].bloqueo) || 0;
    var pos = posicionAtaque(atacante, objetivo);
    if (pos === 'frente') return base;
    if (pos === 'flanco') return Math.round(base / 2);
    return 0; // espalda: impacto garantizado, sin bloqueo
  }
  function calculoDano(state, atacante, objetivo, poderBase, bonosExtra) {
    var bonos = bonosPoder(state, atacante) + (bonosExtra || 0);
    var ba = bonosArmadura(state, atacante, objetivo);
    var armadura = CLASSES[objetivo.tipo].armadura;
    var verdadero = esDanoVerdadero(atacante);
    return { poder: poderBase, bonos: bonos, armadura: armadura,
      bonosArmadura: verdadero ? 0 : ba.total,
      armaduraTotal: verdadero ? 0
        : Math.max(0, Math.min(85, armadura + ba.total)),
      posicion: ba.posicion,
      bloqueo: probabilidadBloqueo(atacante, objetivo),
      piedra: !verdadero && ba.piedra > 0,
      barrera: !verdadero && ba.barrera > 0, danoVerdadero: verdadero,
      dano: verdadero ? Math.max(0, (poderBase || 0) + bonos)
        : danoFormula(poderBase, bonos, armadura, ba.total) };
  }
  function danarFormula(state, atacante, objetivo, poderBase, nota, bonosExtra) {
    var calc = calculoDano(state, atacante, objetivo, poderBase, bonosExtra);
    // 8.47: tirada de bloqueo por orientación. Solo daño físico
    // o de proyectil; de frente base completa, flanco mitad,
    // espalda 0%. Si bloquea, no entra daño.
    if (calc.bloqueo > 0 && tirar(state) * 100 < calc.bloqueo) {
      state.log.push('🛡 BLOQUEADO: ' + etiqueta(objetivo) +
        ' bloquea el golpe ' +
        (calc.posicion === 'frente' ? 'de frente' : 'por el flanco') +
        ' (' + calc.bloqueo + '% de bloqueo por orientación); ' +
        etiqueta(atacante) + ' no hace daño' +
        (nota ? ' (' + nota + ')' : '') + '.');
      return 0;
    }
    danar(state, atacante, objetivo, calc.dano,
      (nota ? nota + '; ' : '') + 'Poder ' + calc.poder +
      (calc.bonos ? '+' + calc.bonos : '') +
      (calc.danoVerdadero
        ? ' de daño verdadero, no se puede bloquear'
        : ' contra Armadura ' + calc.armaduraTotal + '%'));
    return calc.dano;
  }
  function potenciar(state, fuente, objetivo, bonoPoder, bonoArmadura, turnos) {
    objetivo.bonoPoder = Math.max(objetivo.bonoPoder || 0, bonoPoder || 0);
    objetivo.bonoArmadura = Math.max(objetivo.bonoArmadura || 0,
      bonoArmadura || 0);
    objetivo.turnosBono = Math.max(objetivo.turnosBono || 0, turnos || 3);
    state.log.push('💫 ' + etiqueta(fuente) + ' potencia a ' +
      etiqueta(objetivo) + ': +' + (bonoPoder || 0) + ' Poder y +' +
      (bonoArmadura || 0) + ' Armadura.');
  }
  function congelar(state, fuente, objetivo) {
    objetivo.paralizado = Math.max(objetivo.paralizado || 0, 1);
    objetivo.ralentizado = true;
    state.log.push('❄ ' + etiqueta(fuente) + ' congela a ' +
      etiqueta(objetivo) + ': pierde su próximo turno (sin daño).');
  }
  function vistaPreviaAtaque(state, atacante, objetivo) {
    var ca = CLASSES[atacante.tipo], co = CLASSES[objetivo.tipo];
    if (objetivo.team === atacante.team) {
      var enArea = aliadosCuraGlobal(state, atacante);
      return { esCura: !!ca.cura, esApoyo: !ca.cura, dano: ca.cura
          ? -Math.min(ca.cura || 0, objetivo.maxHp - objetivo.hp) : 0,
        curaPorAliado: ca.cura || 0,
        aliadosEnArea: enArea.map(function (o) { return o.id; }),
        aliadosCura: enArea.map(function (o) { return o.id; }),
        totalCura: enArea.reduce(function (suma, o) {
          return suma + Math.min(ca.cura || 0, o.maxHp - o.hp);
        }, 0),
        poder: ca.poder, armadura: co.armadura,
        acierto: 100, critico: 0, posicion: 'aliado',
        tipoAtaque: ca.tipoAtaque };
    }
    if (atacante.tipo === 'golemhielo') {
      return { esCura: false, esCongela: true, dano: 0, poder: 0,
        bonos: 0, armadura: co.armadura, bonosArmadura: 0,
        armaduraTotal: co.armadura, acierto: 100, critico: 0,
        bloqueo: 0, danoCritico: 0, danoBloqueado: 0,
        posicion: posicionAtaque(atacante, objetivo),
        tipoAtaque: ca.tipoAtaque, patron: patronArea(atacante.tipo),
        danoArea: 0, victimasArea: [] };
    }
    var calc = calculoDano(state, atacante, objetivo, ca.poder, 0);
    return {
      esCura: false, dano: calc.dano, danoCritico: calc.dano,
      danoBloqueado: 0, acierto: 100 - calc.bloqueo, critico: 0,
      bloqueo: calc.bloqueo,
      posicion: calc.posicion, tipoAtaque: ca.tipoAtaque,
      poder: calc.poder, bonos: calc.bonos,
      armadura: calc.armadura, bonosArmadura: calc.bonosArmadura,
      armaduraTotal: calc.armaduraTotal, formula: FORMULA_DANO,
      barrera: calc.barrera, piedra: calc.piedra,
      enTorre: enTorre(state, atacante),
      bonoTorre: enTorre(state, atacante) ? 4 : 0,
      danoVerdadero: esDanoVerdadero(atacante),
      patron: patronArea(atacante.tipo),
      danoArea: patronArea(atacante.tipo).danoExtra,
      victimasArea: victimasPatron(state, atacante, objetivo.x, objetivo.y,
        objetivo.id).map(function (v) { return v.id; })
    };
  }
  function casillasMovimiento(state, u) {
    if (CLASSES[u.tipo].movimiento <= 0) return []; // altares: fijos
    var max = CLASSES[u.tipo].movimiento - (u.ralentizado ? 2 : 0);
    if (max < 1) max = 1;
    var vistos = {}; vistos[u.x + ',' + u.y] = { x: u.x, y: u.y, d: 0, camino: [] };
    var cola = [vistos[u.x + ',' + u.y]], res = [];
    while (cola.length) {
      var c = cola.shift();
      if (c.d === max) continue;
      DIRS.forEach(function (dir) {
        var nx = c.x + dir.x, ny = c.y + dir.y, k = nx + ',' + ny;
        if (nx < 0 || ny < 0 || nx >= BOARD || ny >= BOARD || k in vistos) return;
        var ocupante = enCasilla(state, nx, ny);
        var ocupada = !!ocupante;
        var aliado = ocupada && ocupante.team === u.team;
        var bloqueada = !esJugable(state, nx, ny);
        // Obstáculos y esquinas recortadas bloquean; quien vuela pasa por
        // encima pero no puede aterrizar ahí.
        if (bloqueada && !CLASSES[u.tipo].vuela) return;
        // v5.3: entre aliados sí hay paso (se atraviesa su casilla);
        // solo no se puede terminar encima de otra unidad. Los
        // enemigos sí bloquean el paso.
        if (ocupada && !aliado && !CLASSES[u.tipo].vuela) return;
        var nodo = { x: nx, y: ny, d: c.d + 1, camino: c.camino.concat([{ x: nx, y: ny }]) };
        vistos[k] = nodo;
        if (!ocupada && !bloqueada) res.push(nodo);
        cola.push(nodo);
      });
    }
    return res;
  }

  function alcanceEfectivo(state, u) {
    // 8.16 (Luis): la asesina solo ataca los cuadros laterales
    // pegados a sus lados; ni el altar le abre las diagonales.
    if (u.tipo === 'asesino') return 1;
    return CLASSES[u.tipo].alcance + (enTorre(state, u) ? 1 : 0);
  }
  function objetivos(state, u) {
    var alcance = alcanceEfectivo(state, u), cl = CLASSES[u.tipo];
    return state.units.filter(function (o) {
      if (!o.vivo) return false;
      if (o.team === u.team) {
        // v6.5 cura global: cualquier aliado herido del tablero.
        if (cl.cura) return o.hp < o.maxHp ||
          (o.id === u.id && aliadosCuraGlobal(state, u).length > 0);
        // Xochipilli potencia a un aliado; el Altar de Barrera refuerza
        // a los aliados pegados (o a sí misma). Sin daño directo.
        if (u.tipo === 'encantadora') return o.id !== u.id &&
          distancia(u, o) <= alcance &&
          (distancia(u, o) <= 1 || lineaVision(state, u, o));
        if (u.tipo === 'torrebarrera') return distancia(u, o) <= 1;
        return false;
      }
      // Soporte/control sin daño directo: solo Tláloc actúa
      // sobre enemigos, y congela sin dañar.
      if (cl.sinDanoDirecto && u.tipo !== 'golemhielo') return false;
      if (distancia(u, o) > alcance) return false;
      // 8.16 (Luis): la asesina no da a todo su alrededor: solo
      // a los cuadros laterales (norte/este/sur/oeste). Una
      // diagonal nunca es objetivo de su ataque normal.
      if (u.tipo === 'asesino') return distancia(u, o) === 1;
      // 8.13 (Luis): la maga (Mictecacihuatl) hace dano en los 4
      // cuadros en linea: solo alcanza alineada en fila o columna;
      // un obstaculo corta las espinas, las unidades no.
      if (u.tipo === 'bruja') {
        if (o.x !== u.x && o.y !== u.y) return false;
        var pasoX = Math.sign(o.x - u.x), pasoY = Math.sign(o.y - u.y);
        for (var paso = 1; paso < distancia(u, o); paso++) {
          if (obstaculoEn(state, u.x + pasoX * paso, u.y + pasoY * paso)) {
            return false;
          }
        }
        return true;
      }
      if (distancia(u, o) > 1 && !lineaVision(state, u, o)) return false;
      return true;
    });
  }
  // v5.6: todas las casillas al alcance de ataque, ocupadas o vacías.
  // Luis: al dar Atacar no lo dejaba seleccionar al enemigo; debería
  // poder atacar en cualquier cuadro aunque esté vacío.
  function casillasAtaque(state, u) {
    // Soporte/control sin daño directo no golpea casillas vacías:
    // actúa sobre aliados (cura/potencia/bloqueo) o congela.
    if (CLASSES[u.tipo].sinDanoDirecto) return [];
    var alcance = alcanceEfectivo(state, u), res = [];
    // 8.16 (Luis): casillas rojas de la asesina = solo sus 4
    // cuadros laterales, sin diagonales.
    if (u.tipo === 'asesino') {
      DIRS.forEach(function (dir) {
        var cx = u.x + dir.x, cy = u.y + dir.y;
        if (esJugable(state, cx, cy)) res.push({ x: cx, y: cy });
      });
      return res;
    }
    // 8.13: las casillas rojas de la maga son solo sus 4 lineas
    // rectas (norte/este/sur/oeste), 4 cuadros cada una.
    if (u.tipo === 'bruja') {
      DIRS.forEach(function (dir) {
        for (var paso = 1; paso <= alcance; paso++) {
          var cx = u.x + dir.x * paso, cy = u.y + dir.y * paso;
          if (!esJugable(state, cx, cy)) break;
          res.push({ x: cx, y: cy });
        }
      });
      return res;
    }
    for (var y = 0; y < BOARD; y++) for (var x = 0; x < BOARD; x++) {
      var d = Math.abs(x - u.x) + Math.abs(y - u.y);
      if (d < 1 || d > alcance || !esJugable(state, x, y)) continue;
      if (d > 1 && !lineaVision(state, u, { x: x, y: y })) continue;
      res.push({ x: x, y: y });
    }
    return res;
  }
  // Daño que cae en una casilla vacía (patrón «uno»): mitad del daño
  // base a los enemigos pegados al punto de impacto.
  function poderCasillaVacia(state, u) {
    return Math.ceil((CLASSES[u.tipo].poder + bonosPoder(state, u)) / 2);
  }
  function danoCasillaVacia(state, u, objetivo) {
    if (!objetivo) return poderCasillaVacia(state, u);
    return calculoDano(state, u, objetivo,
      Math.ceil(CLASSES[u.tipo].poder / 2),
      Math.ceil(bonosPoder(state, u) / 2)).dano;
  }
  // v6.4: cuadros del patrón de área si la unidad ataca la casilla
  // (x,y). Cruz: centro + 4 lados. Alrededor: los 8 cuadros que
  // rodean a la unidad. Lados4: solo los 4 pegados a sus lados.
  // Línea: la recta del atacante al objetivo
  // hasta su alcance (si no está alineado, solo el objetivo).
  // Cura global: las casillas de todos los aliados heridos. Uno: solo (x,y).
  function casillasPatron(state, u, x, y, patronTipo) {
    var patron = patronTipo ? (PATRONES_AREA[patronTipo] || patronArea(u.tipo))
      : patronArea(u.tipo), res = [], vistos = {};
    function agregar(cx, cy, centro) {
      var k = cx + ',' + cy;
      if (vistos[k] || !esJugable(state, cx, cy)) return;
      vistos[k] = 1;
      res.push({ x: cx, y: cy, centro: !!centro });
    }
    if (patron.tipo === 'cruz') {
      agregar(x, y, true);
      DIRS.forEach(function (d) { agregar(x + d.x, y + d.y, false); });
    } else if (patron.tipo === 'alrededor') {
      agregar(x, y, true);
      for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
        if (dx || dy) agregar(u.x + dx, u.y + dy, false);
      }
    } else if (patron.tipo === 'lados4') {
      // 8.13 (Luis): la asesina ataca las 4 de alrededor, los
      // cuadros pegados a sus lados; las diagonales quedan fuera.
      DIRS.forEach(function (d) {
        agregar(u.x + d.x, u.y + d.y, u.x + d.x === x && u.y + d.y === y);
      });
    } else if (patron.tipo === 'linea' && (x === u.x || y === u.y) &&
        !(x === u.x && y === u.y)) {
      var dxl = Math.sign(x - u.x), dyl = Math.sign(y - u.y);
      var alcance = patronTipo ? alcanceEspecial(u.tipo)
        : alcanceEfectivo(state, u);
      for (var paso = 1; paso <= alcance; paso++) {
        var cx = u.x + dxl * paso, cy = u.y + dyl * paso;
        if (!esJugable(state, cx, cy)) break;
        agregar(cx, cy, cx === x && cy === y);
      }
      if (!res.length) agregar(x, y, true);
    } else if (patron.tipo === 'areaCura') {
      // v6.5: la cura llega a todo el tablero; el patrón marca las
      // casillas de los aliados heridos que van a recibirla.
      aliadosCuraGlobal(state, u).forEach(function (o) {
        agregar(o.x, o.y, o.x === x && o.y === y);
      });
    } else {
      agregar(x, y, true);
    }
    return res;
  }
  function casillasPatronEspecial(state, u, x, y) {
    return casillasPatron(state, u, x, y, patronEspecial(u.tipo).tipo);
  }
  // 8.12 (Luis): los ataques de área afectan a TODOS dentro del
  // área, aliados incluidos (y al propio atacante si queda dentro
  // del patrón), sin contar el objetivo principal, que ya recibe
  // el golpe completo. Nada de fuego amigo selectivo.
  function victimasPatron(state, u, x, y, excluirId) {
    var cuadros = {};
    casillasPatron(state, u, x, y).forEach(function (c) {
      cuadros[c.x + ',' + c.y] = 1;
    });
    return state.units.filter(function (o) {
      return o.vivo && o.id !== excluirId &&
        cuadros[o.x + ',' + o.y];
    });
  }
  function danoPatron(state, u, objetivo) {
    var poderArea = patronArea(u.tipo).danoExtra;
    if (!poderArea) return 0;
    if (!objetivo) return poderArea + bonosPoder(state, u);
    return calculoDano(state, u, objetivo, poderArea, 0).dano;
  }
  // Aplica el daño de área del patrón a todos los secundarios.
  function aplicarPatronArea(state, u, x, y, excluirId) {
    var patron = patronArea(u.tipo);
    if (!patron.danoExtra) return [];
    var victimas = victimasPatron(state, u, x, y, excluirId);
    victimas.forEach(function (v) {
      danarFormula(state, u, v, patron.danoExtra,
        'patrón ' + patron.nombre.toLowerCase());
      if ((u.tipo === 'espiritu' || u.tipo === 'bruja') && v.vivo) {
        v.veneno = 2;
        state.log.push('☠ ' + etiqueta(v) + ' queda envenenado.');
      }
    });
    return victimas;
  }
  // Víctimas si el golpe cae en una casilla vacía: TODOS los que
  // estén dentro del área (para «uno», todos los pegados al punto
  // de impacto, aliados incluidos).
  function victimasCasillaVacia(state, u, x, y) {
    if (patronArea(u.tipo).tipo === 'uno') {
      return state.units.filter(function (o) {
        return o.vivo &&
          Math.abs(o.x - x) + Math.abs(o.y - y) <= 1;
      });
    }
    return victimasPatron(state, u, x, y, null);
  }
  function objetivosHabilidad(state, u) {
    if (u.enfriamiento > 0) return [];
    return state.units.filter(function (o) {
      if (!o.vivo) return false;
      var d = distancia(u, o);
      if (d > 1 && u.tipo !== 'jinete' && u.tipo !== 'furgon' &&
          u.tipo !== 'golememboscada' && u.tipo !== 'clerigo' &&
          !lineaVision(state, u, o)) return false;
      switch (u.tipo) {
        case 'caballero': case 'dragontirano':
          return o.team !== u.team && d <= 1;
        case 'torrebarrera': return false; // alrededor, sin objetivo único
        case 'asesino': case 'golemlodo': return false; // sin objetivo único
        case 'torrerayo': return o.team !== u.team && d <= 4;
        case 'espiritu': return o.team !== u.team && d <= 3;
        case 'arquero':
          return o.team !== u.team && (o.x === u.x || o.y === u.y) && d >= 1 && d <= 5;
        case 'mago': return o.team !== u.team && d <= 2;
        case 'piromante': return o.team !== u.team && d <= 3;
        case 'encantadora': // recupera el turno de un aliado
          return o.team === u.team && o.id !== u.id && d <= 3;
        case 'clerigo': // v6.5: Misa global, sin distancia ni obstáculos
          return o.team === u.team && (o.hp < o.maxHp ||
            (o.id === u.id && aliadosCuraGlobal(state, u).length > 0));
        case 'dragon':
          return o.team !== u.team && (o.x === u.x || o.y === u.y) && d >= 1 && d <= 3;
        case 'bruja': // 8.13: su linea llega a 4 cuadros
          return o.team !== u.team && (o.x === u.x || o.y === u.y) && d >= 1 && d <= 4;
        case 'golemhielo': return o.team !== u.team && d <= 2;
        case 'jinete': case 'furgon': case 'golememboscada':
          if (o.team === u.team || d < 2 || d > (u.tipo === 'golememboscada' ? 5 : 4)) return false;
          return DIRS.some(function (dir) {
            var cx = o.x + dir.x, cy = o.y + dir.y;
            return esJugable(state, cx, cy) && !enCasilla(state, cx, cy);
          });
        case 'golem': return false;
        default: return false;
      }
    });
  }
  function habilidadLista(state, u) {
    if (u.enfriamiento > 0 || !listaParaActuar(u)) return false;
    if (u.tipo === 'torrebarrera') return true; // siempre puede bloquear
    if (['golem', 'asesino', 'golemlodo'].indexOf(u.tipo) >= 0) {
      return state.units.some(function (o) {
        if (!o.vivo || o.team === u.team) return false;
        // 8.13: la asesina solo cuenta enemigos en sus 4 lados.
        return u.tipo === 'asesino'
          ? Math.abs(o.x - u.x) + Math.abs(o.y - u.y) === 1
          : Math.abs(o.x - u.x) <= 1 && Math.abs(o.y - u.y) <= 1;
      });
    }
    return objetivosHabilidad(state, u).length > 0;
  }

  function danar(state, atacante, objetivo, cantidad, nota) {
    objetivo.hp -= cantidad;
    state.log.push('⚔ ' + etiqueta(atacante) + ' hace ' + cantidad + ' de daño a ' +
      etiqueta(objetivo) + (nota ? ' (' + nota + ')' : '') + '.');
    if (objetivo.hp <= 0) {
      objetivo.hp = 0; objetivo.vivo = false;
      state.log.push('💀 ' + etiqueta(objetivo) + ' cae.');
    }
  }
  function clavePosicion(state) {
    return state.turn + '|' + state.units.filter(function (u) { return u.vivo; })
      .map(function (u) { return u.id + ':' + u.x + ',' + u.y + ',' + u.hp + ',' + u.facing; })
      .sort().join(';');
  }
  function registrarRepeticion(state) {
    if (state.winner !== null) return;
    var k = clavePosicion(state);
    state.repeticiones[k] = (state.repeticiones[k] || 0) + 1;
    if (state.repeticiones[k] >= 3) {
      state.winner = 'empate';
      state.log.push('🤝 Empate por repetición de posición (3 veces la misma).');
    }
  }
  function revisarVictoria(state) {
    if (state.winner !== null) return;
    var vivos = [0, 1].map(function (t) {
      return state.units.some(function (u) { return u.team === t && u.vivo; });
    });
    if (!vivos[0] && !vivos[1]) {
      state.winner = 'empate';
      state.log.push('🤝 Empate: los dos equipos cayeron al mismo tiempo.');
    } else if (!vivos[0] || !vivos[1]) {
      state.winner = vivos[0] ? 0 : 1;
      state.log.push('🏆 ¡Victoria del equipo ' + nombreEquipo(state.winner) + '!');
    }
  }
  // 8.5/8.16 (Luis): Itzpapálotl, con menos de 4 de vida, gana
  // la habilidad de explotar (sin importar si hay otra asesina).
  // Ojo con la diferencia que marcó Luis: su ataque normal y su
  // habilidad solo dan a los cuadros LATERALES, pero la
  // explosión sí alcanza a TODOS los de su alrededor: los 8
  // cuadros que la rodean, diagonales incluidas. Hace 99 de daño
  // directo (sin armadura ni bloqueo) a enemigos y aliados en
  // esos cuadros; ella cae.
  var VIDA_PARA_EXPLOTAR = 4; // estrictamente menos de 4
  var DANO_EXPLOSION = 99;
  function puedeExplotar(state, u) {
    return !!(u && u.vivo && u.tipo === 'asesino' &&
      u.hp > 0 && u.hp < VIDA_PARA_EXPLOTAR);
  }
  function casillasExplosion(state, u) {
    var res = [];
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
      var c = { x: u.x + dx, y: u.y + dy };
      if (esJugable(state, c.x, c.y)) res.push(c);
    }
    return res;
  }
  function victimasExplosion(state, u) {
    return state.units.filter(function (o) {
      return o.vivo && o.id !== u.id &&
        Math.abs(o.x - u.x) <= 1 && Math.abs(o.y - u.y) <= 1;
    });
  }
  function direccionHacia(u, o) {
    var dx = o.x - u.x, dy = o.y - u.y;
    if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 1 : 3;
    return dy >= 0 ? 2 : 0;
  }
  // Fase de defensa obligatoria SOLO al terminar la activación
  // (mover+atacar, atacar+mover, habilidad+mover, mover+habilidad,
  // o Pasar con una unidad activada o elegida): nunca aparece a
  // mitad de la activación ni bloquea atacar en orden libre.
  // Completar la activación ya NO pasa el turno: primero hay que elegir la
  // dirección de frente/defensa y confirmarla (o confirmar la
  // actual). Solo entonces se aplica la recuperación y pasa el
  // turno. Si la acción ganó la partida, no hay fase de defensa.
  function entrarFaseDefensa(state, u, facing) {
    // Si la unidad cayo con su propia accion (area amiga), no
    // hay fase de defensa: su activacion termina y pasa el
    // turno. Antes quedaba defensa pendiente de una muerta y
    // confirmar fallaba («No hay fase de defensa pendiente»).
    if (!u.vivo) {
      state.undo = null;
      state.movedUnitId = null;
      state.attackedUnitId = null;
      state.defensaPendienteId = null;
      revisarVictoria(state);
      if (state.winner === null) {
        registrarFinTurno(state, state.turn, false);
        pasarTurno(state, false);
      }
      return { ok: true, fin: true, murio: true, unitId: u.id };
    }
    if (facing !== undefined && [0, 1, 2, 3].indexOf(facing) >= 0) u.facing = facing;
    state.undo = null;
    revisarVictoria(state);
    if (state.winner !== null) {
      state.movedUnitId = null;
      state.attackedUnitId = null;
      state.defensaPendienteId = null;
      return { ok: true, fin: true };
    }
    state.defensaPendienteId = u.id;
    state.log.push('🛡 Fase de defensa: ' + etiqueta(u) +
      ' debe elegir hacia dónde mira antes de terminar el turno ' +
      '(ahora mira al ' + NOMBRES_DIR[u.facing] + ').');
    return { ok: true, defensaPendiente: true, unitId: u.id };
  }
  // 8.5: rendicion por inactividad. Si entre los dos equipos se
  // pasan 5 turnos seguidos sin mover, atacar ni usar habilidad,
  // pierde el equipo que paso primero. Cualquier accion real
  // reinicia la cuenta.
  var PASES_PARA_RENDICION = 5;
  function registrarFinTurno(state, team, esPase) {
    if (!esPase) {
      state.pasesSeguidos = 0;
      state.primerEquipoPase = null;
      return false;
    }
    if (!state.pasesSeguidos) state.primerEquipoPase = team;
    state.pasesSeguidos = (state.pasesSeguidos || 0) + 1;
    state.log.push('⏭ Pase ' + state.pasesSeguidos + '/' +
      PASES_PARA_RENDICION + ' sin acción: si llegan a ' +
      PASES_PARA_RENDICION + ' seguidos, pierde el equipo ' +
      nombreEquipo(state.primerEquipoPase) + ', que pasó primero.');
    if (state.pasesSeguidos >= PASES_PARA_RENDICION) {
      state.winner = 1 - state.primerEquipoPase;
      state.log.push('🏳 Rendición por inactividad: el equipo ' +
        nombreEquipo(state.primerEquipoPase) + ' pasó primero y entre ' +
        'los dos sumaron ' + PASES_PARA_RENDICION +
        ' pases seguidos sin mover ni atacar. ¡Victoria del equipo ' +
        nombreEquipo(state.winner) + '!');
      return true;
    }
    return false;
  }
  function confirmarDefensa(state, accion) {
    var u = unidad(state, state.defensaPendienteId);
    if (!u || !u.vivo) {
      state.defensaPendienteId = null;
      return { ok: false, error: 'No hay fase de defensa pendiente.' };
    }
    if (accion.unitId && accion.unitId !== u.id) {
      return { ok: false, error: 'La fase de defensa es de ' + etiqueta(u) + '.' };
    }
    if (accion.facing === undefined && !accion.confirmarActual) {
      return { ok: false, error: 'Fase de defensa: elige la dirección ' +
        '(norte, este, sur u oeste) o confirma la actual antes de terminar el turno.' };
    }
    if (accion.facing !== undefined &&
        [0, 1, 2, 3].indexOf(accion.facing) < 0) {
      return { ok: false, error: 'Dirección de defensa no válida.' };
    }
    if (accion.facing !== undefined) u.facing = accion.facing;
    var esPase = !state.movedUnitId && !state.attackedUnitId;
    var equipoSaliente = state.turn;
    // 8.6 (Luis): enfriamiento tras atacar, en TODAS las piezas.
    // El numero de la ficha es los turnos de su casa que la pieza
    // debe esperar sin actuar despues de atacar o usar su
    // habilidad (arquero/asesino/chaneque 1, la mayoria 2, golems
    // y altares de rayo 3). Antes el contador se descontaba al
    // volver su turno y el de 1 quedaba listo de inmediato: el
    // tirador enemigo atacaba turnos seguidos. La marca Recien
    // hace que el primer regreso cuente como turno de espera.
    var ataco = state.attackedUnitId === u.id;
    u.recuperacion = CLASSES[u.tipo].enfriamientoAtaque;
    u.recuperacionRecien = ataco;
    state.undo = null;
    state.movedUnitId = null;
    state.attackedUnitId = null;
    state.defensaPendienteId = null;
    state.log.push('🛡 ✓ Fase de defensa confirmada: ' + etiqueta(u) +
      ' queda defendiendo hacia el ' +
      NOMBRES_DIR[u.facing] + '.' + (ataco
        ? ' ⏳ Enfriamiento: ' + u.recuperacion + ' turno(s) de su casa sin actuar.'
        : ''));
    revisarVictoria(state);
    if (state.winner === null &&
        !registrarFinTurno(state, equipoSaliente, esPase)) {
      pasarTurno(state, esPase);
    }
    return { ok: true, defensaConfirmada: true, unitId: u.id, facing: u.facing,
      pase: esPase, pasesSeguidos: state.pasesSeguidos || 0 };
  }
  function pasarTurno(state, esPase) {
    var saliente = state.turn;
    state.units.forEach(function (u) {
      if (u.team === saliente) {
        u.ralentizado = false;
        if (u.paralizado > 0) u.paralizado--;
        if (u.turnosBono > 0 && --u.turnosBono <= 0) {
          u.bonoPoder = 0; u.bonoArmadura = 0;
        }
      }
    });
    state.turn = 1 - state.turn;
    if (state.torres && state.torres.length) {
      var controladas = state.torres.filter(function (t) {
        return t.team === state.turn;
      }).length;
      if (controladas > 0) {
        state.puntosTorres = state.puntosTorres || [0, 0];
        state.puntosTorres[state.turn] += controladas;
        state.log.push('🗼 El equipo ' + nombreEquipo(state.turn) + ' suma ' +
          controladas + ' punto(s) de torre (total ' +
          state.puntosTorres[state.turn] + ').');
      }
    }
    state.movedUnitId = null;
    state.attackedUnitId = null;
    state.defensaPendienteId = null;
    state.undo = null;
    state.units.forEach(function (u) {
      if (u.team === state.turn) {
        // 8.6: el primer turno de su casa tras atacar/usar la
        // habilidad es turno de espera completo: no se descuenta
        // todavia, solo se quita la marca. Asi el enfriamiento de
        // la ficha (1, 2 o 3) es el numero real de turnos que la
        // pieza se queda sin actuar / sin su habilidad.
        if (u.enfriamiento > 0) {
          if (u.enfriamientoRecien) u.enfriamientoRecien = false;
          else u.enfriamiento--;
        }
        if (u.recuperacion > 0) {
          if (u.recuperacionRecien) u.recuperacionRecien = false;
          else u.recuperacion--;
        }
      }
    });
    state.units.filter(function (u) {
      return u.vivo && u.team === state.turn && u.veneno > 0;
    }).forEach(function (u) {
      u.veneno--; u.hp -= 5;
      state.log.push('☠ ' + etiqueta(u) + ' sufre 5 de daño por veneno.');
      if (u.hp <= 0) {
        u.hp = 0; u.vivo = false;
        state.log.push('💀 ' + etiqueta(u) + ' cae por el veneno.');
      }
    });
    revisarVictoria(state);
    if (state.turn === 0) state.turnNumber++;
    if (state.winner === null && state.turnNumber > (state.limiteTurnos || 80)) {
      var pt = state.puntosTorres || [0, 0];
      if (pt[0] !== pt[1]) {
        state.winner = pt[0] > pt[1] ? 0 : 1;
        state.log.push('🗼 Fin por límite de turnos: gana el equipo ' +
          nombreEquipo(state.winner) + ' por puntos de torre (' +
          pt[0] + ' a ' + pt[1] + ').');
      } else {
        state.winner = 'empate';
        state.log.push('🤝 Empate por límite de turnos (' + state.limiteTurnos + ' rondas).');
      }
    }
    if (state.winner === null && !esPase) registrarRepeticion(state);
    if (state.winner === null) {
      var listas = state.units.filter(function (u) {
        return u.team === state.turn && listaParaActuar(u);
      }).length;
      state.log.push('Turno del equipo ' + nombreEquipo(state.turn) +
        ' (' + listas + ' unidad(es) lista(s)).');
    }
  }

  // 8.47 (Luis): como en el juego original, NO existe ataque
  // de oportunidad: salir de una casilla continua, intentar
  // huir o pasar junto a un enemigo no provoca ningún golpe
  // gratuito de reacción. La defensa por orientación es el
  // bloqueo frontal/lateral/espalda (probabilidadBloqueo).
  function enAreaAtaque(state, enemigo, x, y) {
    if (!enemigo.vivo || enemigo.paralizado > 0 ||
        CLASSES[enemigo.tipo].sinDanoDirecto) return false;
    return casillasAtaque(state, enemigo).some(function (c) {
      return c.x === x && c.y === y;
    });
  }
  // Casilla continua = pegada por un lado (4 lados). La
  // diagonal no es continua.
  function esAdyacente(a, b) {
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
  }
  // 8.29 (Luis): confirmar fases de ataque, movimiento y
  // defensa. Una sola fuente para la app: cada fase queda
  // 'confirmada', 'en-curso', 'pendiente' o 'no-aplica'
  // (torres/altares no tienen fase de movimiento).
  function fasesActivacion(state, u) {
    if (!u) return { movimiento: 'pendiente', ataque: 'pendiente',
      defensa: 'pendiente' };
    return {
      movimiento: esInmovil(u) ? 'no-aplica'
        : (state.movedUnitId === u.id ? 'confirmada' : 'pendiente'),
      ataque: state.attackedUnitId === u.id ? 'confirmada' : 'pendiente',
      defensa: state.defensaPendienteId === u.id ? 'en-curso' : 'pendiente'
    };
  }

  function aplicarAccion(state, team, accion) {
    if (state.attackedUnitId === undefined) state.attackedUnitId = null;
    if (state.movedUnitId === undefined) state.movedUnitId = null;
    if (state.defensaPendienteId === undefined) state.defensaPendienteId = null;
    if (state.pasesSeguidos === undefined) state.pasesSeguidos = 0;
    if (state.primerEquipoPase === undefined) state.primerEquipoPase = null;
    if (state.winner !== null) return { ok: false, error: 'La partida ya terminó.' };
    if (!accion || !accion.type) return { ok: false, error: 'Acción inválida.' };
    if (accion.type === 'surrender') {
      state.winner = 1 - team;
      state.log.push('🏳 El equipo ' + nombreEquipo(team) + ' se rinde. ¡Victoria del equipo ' +
        nombreEquipo(state.winner) + '!');
      return { ok: true };
    }
    if (team !== state.turn) return { ok: false, error: 'No es tu turno.' };
    // Fase de defensa obligatoria: mientras esté pendiente solo se
    // puede mirar hacia una dirección (face) y confirmarla
    // (defensa/confirmarDefensa, o endTurn con dirección elegida o
    // confirmarActual). Nada más termina ni sigue la activación.
    if (accion.type === 'defensa' || accion.type === 'confirmarDefensa') {
      if (!state.defensaPendienteId) {
        return { ok: false, error: 'No hay fase de defensa pendiente.' };
      }
      return confirmarDefensa(state, accion);
    }
    if (state.defensaPendienteId && accion.type !== 'face' &&
        accion.type !== 'endTurn') {
      var enDefensa = unidad(state, state.defensaPendienteId);
      return { ok: false, error: '🛡 Fase de defensa: elige hacia dónde mira ' +
        (enDefensa ? etiqueta(enDefensa) : 'tu unidad') +
        ' y confirma antes de terminar el turno.' };
    }
    if (accion.type === 'endTurn') {
      if (state.defensaPendienteId) {
        // Pasar sin elegir ni confirmar la dirección no termina.
        return confirmarDefensa(state, accion);
      }
      var movida = (state.movedUnitId || state.attackedUnitId)
        ? unidad(state, state.movedUnitId || state.attackedUnitId) : null;
      if (!movida && accion.unitId) {
        var defensora = unidad(state, accion.unitId);
        if (defensora && defensora.vivo && defensora.team === team &&
            listaParaActuar(defensora)) movida = defensora;
      }
      if (movida) {
        // Pasar abre la fase de defensa de esa unidad; el turno no
        // pasa hasta elegir dirección y confirmar.
        return entrarFaseDefensa(state, movida, accion.facing);
      }
      if (state.units.some(function (o) {
        return o.team === team && listaParaActuar(o);
      })) {
        return { ok: false, error: '🛡 Elige una unidad lista y termina ' +
          'con su fase de defensa: toca Pasar con la unidad elegida, ' +
          'elige hacia dónde mira y confirma.' };
      }
      // Sin ninguna unidad lista (recuperación/parálisis) sí se pasa.
      state.log.push('El equipo ' + nombreEquipo(team) + ' pasa su turno.');
      if (!registrarFinTurno(state, team, true)) pasarTurno(state, true);
      return { ok: true, pase: true,
        pasesSeguidos: state.pasesSeguidos || 0 };
    }
    if (accion.type === 'undoMove') {
      if (!state.undo) return { ok: false, error: 'No hay movimiento que deshacer.' };
      var du = unidad(state, state.undo.unitId);
      du.x = state.undo.x; du.y = state.undo.y; du.facing = state.undo.facing;
      state.movedUnitId = null; state.undo = null;
      state.log.push(etiqueta(du) + ' deshace su movimiento.');
      return { ok: true };
    }
    var u = unidad(state, accion.unitId);
    if (!u || !u.vivo) return { ok: false, error: 'Unidad no válida.' };
    if (u.team !== team) return { ok: false, error: 'Esa unidad no es de tu equipo.' };
    if (accion.type === 'face') {
      if (state.defensaPendienteId !== u.id &&
          state.movedUnitId !== u.id && state.attackedUnitId !== u.id) {
        return { ok: false, error: 'Primero mueve o ataca con la unidad; luego eliges hacia dónde mira.' };
      }
      if ([0, 1, 2, 3].indexOf(accion.facing) < 0) return { ok: false, error: 'Dirección no válida.' };
      u.facing = accion.facing;
      return { ok: true, defensaPendiente: state.defensaPendienteId === u.id,
        unitId: u.id, facing: u.facing };
    }
    if (!listaParaActuar(u)) {
      return { ok: false, error: u.paralizado > 0
        ? etiqueta(u) + ' está paralizada este turno.'
        : etiqueta(u) + ' se está recuperando (' + u.recuperacion + ' turno(s)).' };
    }
    var unidadActivaId = state.movedUnitId || state.attackedUnitId;
    if (unidadActivaId && unidadActivaId !== u.id) {
      return { ok: false, error: 'Ya activaste otra unidad este turno; termina con esa unidad.' };
    }

    if (accion.type === 'explode') {
      if (state.attackedUnitId === u.id) {
        return { ok: false, error: etiqueta(u) + ' ya atacó este turno; no puede explotar.' };
      }
      if (u.tipo !== 'asesino') {
        return { ok: false, error: 'Solo Itzpapálotl puede explotar.' };
      }
      if (u.hp >= VIDA_PARA_EXPLOTAR) {
        return { ok: false, error: etiqueta(u) + ' solo puede explotar con menos de ' +
          VIDA_PARA_EXPLOTAR + ' de vida (tiene ' + u.hp + ').' };
      }
      if (!puedeExplotar(state, u)) {
        return { ok: false, error: etiqueta(u) +
          ' no puede explotar ahora.' };
      }
      var victimas = victimasExplosion(state, u);
      state.attackedUnitId = u.id;
      state.undo = null;
      state.log.push('💥 ' + etiqueta(u) + ' explota a su alrededor (8 cuadros): ' +
        DANO_EXPLOSION + ' de daño directo sin armadura.');
      victimas.forEach(function (o) {
        danar(state, u, o, DANO_EXPLOSION, 'explosión');
      });
      u.hp = 0; u.vivo = false;
      state.log.push('💀 ' + etiqueta(u) + ' cae con su explosión.');
      revisarVictoria(state);
      if (state.winner === null) {
        // Cayó: no hay fase de defensa y el turno pasa. Es una
        // acción real, así que reinicia la cuenta de pases.
        registrarFinTurno(state, team, false);
        pasarTurno(state, false);
      } else {
        state.movedUnitId = null;
        state.attackedUnitId = null;
        state.defensaPendienteId = null;
      }
      return { ok: true, explosion: true, unitId: u.id,
        victimas: victimas.map(function (o) { return o.id; }) };
    }

    if (accion.type === 'move') {
      if (state.movedUnitId === u.id) return { ok: false, error: 'Esa unidad ya se movió.' };
      var destino = casillasMovimiento(state, u).filter(function (c) {
        return c.x === accion.x && c.y === accion.y;
      })[0];
      if (!destino) return { ok: false, error: 'Casilla fuera de alcance.' };
      state.undo = { unitId: u.id, x: u.x, y: u.y, facing: u.facing };
      var pasos = destino.camino;
      if (pasos.length >= 2) {
        var penultimo = pasos[pasos.length - 2];
        u.facing = direccionHacia(penultimo, destino);
      } else if (pasos.length === 1) {
        u.facing = direccionHacia({ x: u.x, y: u.y }, destino);
      }
      u.x = accion.x; u.y = accion.y;
      capturarTorre(state, u);
      state.movedUnitId = u.id;
      state.log.push('👟 ' + etiqueta(u) + ' se mueve y mira al ' +
        NOMBRES_DIR[u.facing] + '. ✓ Fase de movimiento confirmada.');
      // 8.47: sin ataque de oportunidad al salir/huir, como en
      // el original: moverse nunca provoca un golpe de reacción.
      // Atacó primero y ahora se movió: activación completa, sigue
      // la fase de defensa obligatoria antes de pasar el turno.
      if (state.attackedUnitId === u.id) {
        var resultadoMover = entrarFaseDefensa(state, u, u.facing);
        return { ok: true, camino: pasos,
          defensaPendiente: !!resultadoMover.defensaPendiente, unitId: u.id };
      }
      return { ok: true, camino: pasos };
    }

    if (accion.type === 'attack') {
      if (state.attackedUnitId === u.id) {
        return { ok: false, error: etiqueta(u) + ' ya atacó este turno; puede moverse o terminar.' };
      }
      var clase = CLASSES[u.tipo];
      // v5.6: ataque a casilla (x,y), ocupada o vacía. Si hay enemigo
      // ahí, golpea a ese enemigo; si está vacía, el golpe cae ahí.
      var o = accion.targetId ? unidad(state, accion.targetId)
        : enCasilla(state, accion.x, accion.y);
      var casillaVacia = !o && accion.x !== undefined && accion.y !== undefined;
      if (casillaVacia) {
        var enAlcance = casillasAtaque(state, u).some(function (c) {
          return c.x === accion.x && c.y === accion.y;
        });
        if (!enAlcance) return { ok: false, error: 'Casilla fuera de alcance.' };
        var facingVacia = accion.facing !== undefined ? accion.facing
          : direccionHacia(u, { x: accion.x, y: accion.y });
        var patronVacia = patronArea(u.tipo);
        var victimas = victimasCasillaVacia(state, u, accion.x, accion.y);
        state.log.push('⚔ ' + etiqueta(u) + ' ataca la casilla (' +
          (accion.x + 1) + ',' + (accion.y + 1) + '): el golpe cae ahí' +
          (victimas.length ? ' y alcanza a ' + victimas.length +
            ' dentro del área (aliados también).' : ', sin nadie en el área.'));
        victimas.forEach(function (v) {
          if (patronVacia.tipo === 'uno') {
            danarFormula(state, u, v, Math.ceil(clase.poder / 2),
              'daño de área', Math.ceil(bonosPoder(state, u) / 2));
          } else {
            danarFormula(state, u, v, patronVacia.danoExtra,
              'patrón ' + patronVacia.nombre.toLowerCase());
          }
          if ((u.tipo === 'espiritu' || u.tipo === 'bruja') && v.vivo) {
            v.veneno = 2;
            state.log.push('☠ ' + etiqueta(v) + ' queda envenenado.');
          }
        });
        state.attackedUnitId = u.id;
        var resultadoVacia = null;
        if (activacionCompleta(state, u)) {
          resultadoVacia = entrarFaseDefensa(state, u, facingVacia);
        } else {
          if ([0, 1, 2, 3].indexOf(facingVacia) >= 0) u.facing = facingVacia;
          state.undo = null;
          revisarVictoria(state);
          if (state.winner === null) {
            state.log.push(etiqueta(u) +
              ' ✓ Fase de ataque confirmada: aún puede moverse o terminar su turno.');
          }
        }
        return { ok: true, casillaVacia: true, victimas: victimas.length,
          defensaPendiente: !!(resultadoVacia && resultadoVacia.defensaPendiente),
          unitId: u.id };
      }
      if (!o || !o.vivo || (o.id === u.id && !clase.cura &&
          u.tipo !== 'torrebarrera')) {
        return { ok: false, error: 'Objetivo no válido.' };
      }
      if (!objetivos(state, u).some(function (t) { return t.id === o.id; })) {
        return { ok: false, error: 'Objetivo fuera de alcance.' };
      }
      var facingFinal = accion.facing !== undefined ? accion.facing
        : (o.id === u.id ? u.facing : direccionHacia(u, o));
      if (o.team === u.team) {
        if (clase.cura) {
          // Cura base global: todos los aliados heridos del tablero.
          curarATodos(state, u, clase.cura, 'canto de flores en toda la arena');
        } else if (u.tipo === 'encantadora') {
          potenciar(state, u, o, 6, 10, 3);
        } else if (u.tipo === 'torrebarrera') {
          state.units.filter(function (a) {
            return a.vivo && a.team === u.team && distancia(u, a) <= 1;
          }).forEach(function (a) { potenciar(state, u, a, 0, 20, 2); });
          state.log.push('🛡 ' + etiqueta(u) +
            ' bloquea: aliados pegados con Armadura extra.');
        }
      } else if (u.tipo === 'golemhielo') {
        congelar(state, u, o);
      } else {
        var prev = vistaPreviaAtaque(state, u, o);
        danarFormula(state, u, o, clase.poder,
          prev.posicion === 'frente' ? 'de frente' : 'por la ' + prev.posicion);
        aplicarPatronArea(state, u, o.x, o.y, o.id);
        if ((u.tipo === 'espiritu' || u.tipo === 'bruja') && o.vivo) {
          o.veneno = 2;
          state.log.push('☠ ' + etiqueta(o) + ' queda envenenado' +
            (u.tipo === 'bruja' ? ' por las espinas negras.' : ' por el humo.'));
        }
      }
      // Orden libre: si ya se movió, atacar completa la activación y
      // abre la fase de defensa obligatoria. Si ataca primero, la
      // misma unidad aún puede moverse (o Pasar a su defensa).
      state.attackedUnitId = u.id;
      var resultadoAtaque = null;
      if (activacionCompleta(state, u)) {
        resultadoAtaque = entrarFaseDefensa(state, u, facingFinal);
      } else {
        if ([0, 1, 2, 3].indexOf(facingFinal) >= 0) u.facing = facingFinal;
        state.undo = null;
        revisarVictoria(state);
        if (state.winner === null) {
          state.log.push(etiqueta(u) + ' ✓ Fase de ataque confirmada: aún puede moverse o terminar su turno.');
        }
      }
      return { ok: true,
        defensaPendiente: !!(resultadoAtaque && resultadoAtaque.defensaPendiente),
        unitId: u.id };
    }

    if (accion.type === 'ability') {
      if (state.attackedUnitId === u.id) {
        return { ok: false, error: etiqueta(u) + ' ya atacó este turno; puede moverse o terminar.' };
      }
      var hab = CLASSES[u.tipo].habilidad;
      if (u.enfriamiento > 0) {
        return { ok: false, error: hab.nombre + ' se recarga en ' + u.enfriamiento + ' turno(s).' };
      }
      var facingHab = accion.facing;
      if (['golem', 'asesino', 'torrebarrera', 'golemlodo'].indexOf(u.tipo) >= 0) {
        // 8.12: alrededor = los 8 cuadros completos; afecta a
        // todos dentro del área, aliados incluidos. 8.13 (Luis):
        // la asesina ataca solo las 4 de alrededor (sus lados,
        // sin diagonales); golems y Altar de Barrera conservan
        // sus 8. Para disparar sigue haciendo falta un enemigo
        // dentro del patrón (salvo el muro de jade).
        var pegados = state.units.filter(function (o2) {
          if (!o2.vivo || o2.id === u.id) return false;
          return u.tipo === 'asesino'
            ? Math.abs(o2.x - u.x) + Math.abs(o2.y - u.y) === 1
            : Math.abs(o2.x - u.x) <= 1 && Math.abs(o2.y - u.y) <= 1;
        });
        var enemigosPegados = pegados.filter(function (o2) {
          return o2.team !== u.team;
        });
        if (!enemigosPegados.length && u.tipo !== 'torrebarrera') {
          return { ok: false, error: 'No hay enemigos pegados.' };
        }
        state.log.push(CLASSES[u.tipo].icono + ' ' + etiqueta(u) + ' usa ' + hab.nombre + '.');
        if (u.tipo === 'torrebarrera') {
          state.units.filter(function (a) {
            return a.vivo && a.team === u.team &&
              Math.abs(a.x - u.x) <= 1 && Math.abs(a.y - u.y) <= 1;
          }).forEach(function (a) { potenciar(state, u, a, 0, 30, 2); });
          pegados = enemigosPegados;
          pegados.forEach(function (o2) {
            o2.ralentizado = true;
            state.log.push('🐌 ' + etiqueta(o2) +
              ' queda ralentizado por el muro de jade.');
          });
        } else {
          pegados.forEach(function (o2) {
            var danoPegado = danarFormula(state, u, o2,
              CLASSES[u.tipo].poderHabilidad, hab.nombre);
            if (danoPegado > 0 && o2.vivo && u.tipo === 'golemlodo') {
              o2.ralentizado = true;
              state.log.push('🐌 ' + etiqueta(o2) + ' queda ralentizado.');
            }
          });
        }
      } else {
        var t = unidad(state, accion.targetId);
        if (!t || !objetivosHabilidad(state, u).some(function (x) { return x.id === t.id; })) {
          return { ok: false, error: 'Objetivo no válido para ' + hab.nombre + '.' };
        }
        if (facingHab === undefined) facingHab = t.id === u.id ? u.facing : direccionHacia(u, t);
        state.log.push(CLASSES[u.tipo].icono + ' ' + etiqueta(u) + ' usa ' + hab.nombre + '.');
        if (u.tipo === 'caballero') danarFormula(state, u, t, CLASSES.caballero.poderHabilidad, hab.nombre);
        else if (u.tipo === 'dragontirano') {
          var danoTirano = danarFormula(state, u, t,
            CLASSES.dragontirano.poderHabilidad, hab.nombre);
          if (danoTirano > 0 && t.vivo) { t.veneno = 2; state.log.push('☠ ' + etiqueta(t) + ' queda envenenado.'); }
        }
        else if (u.tipo === 'arquero') danarFormula(state, u, t, CLASSES.arquero.poderHabilidad, hab.nombre);
        else if (u.tipo === 'clerigo') {
          curarATodos(state, u, CLASSES.clerigo.curaHabilidad, 'Misa de flores');
        } else if (u.tipo === 'mago' || u.tipo === 'piromante' || u.tipo === 'torrerayo') {
          var cx = t.x, cy = t.y;
          danarFormula(state, u, t, CLASSES[u.tipo].poderHabilidad, hab.nombre);
          state.units.filter(function (o2) {
            return o2.vivo && o2.id !== t.id &&
              Math.abs(o2.x - cx) + Math.abs(o2.y - cy) <= 1;
          }).forEach(function (o2) {
            danarFormula(state, u, o2, PODER_AREA_HABILIDAD[u.tipo],
              'cruz de 5, todos dentro del área');
          });
        } else if (u.tipo === 'encantadora') {
          t.recuperacion = 0;
          t.recuperacionRecien = false;
          t.paralizado = 0;
          if (t.enfriamiento > 0) t.enfriamiento--;
          state.log.push('💫 ' + etiqueta(t) + ' recupera su turno.');
          potenciar(state, u, t, 4, 10, 3);
        } else if (u.tipo === 'espiritu') {
          var ex = t.x, ey = t.y;
          state.units.filter(function (o2) {
            return o2.vivo &&
              Math.abs(o2.x - ex) + Math.abs(o2.y - ey) <= 1;
          }).forEach(function (o2) {
            danarFormula(state, u, o2, CLASSES.espiritu.poderHabilidad, 'nube venenosa, todos dentro del área');
            if (o2.vivo) {
              o2.veneno = 2;
              state.log.push('☠ ' + etiqueta(o2) + ' queda envenenado por la nube.');
            }
          });
        } else if (u.tipo === 'dragon' || u.tipo === 'bruja') {
          var dx = Math.sign(t.x - u.x), dy = Math.sign(t.y - u.y);
          var alcanceLinea = alcanceEspecial(u.tipo); // bruja 4, dragon 3
          for (var paso = 1; paso <= alcanceLinea; paso++) {
            if (obstaculoEn(state, u.x + dx * paso, u.y + dy * paso)) break;
            var victima = enCasilla(state, u.x + dx * paso, u.y + dy * paso);
            if (victima) { // 8.12: la línea afecta a todos en ella
              if (u.tipo === 'dragon') {
                danarFormula(state, u, victima,
                  CLASSES.dragon.poderHabilidad, 'línea recta');
              } else {
                danarFormula(state, u, victima,
                  CLASSES.bruja.poderHabilidad, 'línea recta');
                if (victima.vivo) {
                  victima.veneno = 2;
                  state.log.push('☠ ' + etiqueta(victima) + ' queda envenenado.');
                }
              }
            }
          }
        } else if (u.tipo === 'golemhielo') {
          // Tormenta en cruz de 5: congela sin daño directo.
          var hx = t.x, hy = t.y;
          state.units.filter(function (o2) {
            return o2.vivo &&
              Math.abs(o2.x - hx) + Math.abs(o2.y - hy) <= 1;
          }).forEach(function (o2) { congelar(state, u, o2); });
        } else if (u.tipo === 'jinete' || u.tipo === 'furgon' || u.tipo === 'golememboscada') {
          var junto = DIRS.map(function (dir) { return { x: t.x + dir.x, y: t.y + dir.y }; })
            .filter(function (c) {
              return esJugable(state, c.x, c.y) && !enCasilla(state, c.x, c.y);
            }).sort(function (a, b) {
              return (Math.abs(a.x - u.x) + Math.abs(a.y - u.y)) -
                     (Math.abs(b.x - u.x) + Math.abs(b.y - u.y));
            })[0];
          if (!junto) return { ok: false, error: 'No hay casilla libre junto a ese enemigo para cargar.' };
          u.x = junto.x; u.y = junto.y;
          capturarTorre(state, u);
          state.log.push(CLASSES[u.tipo].icono + ' ' + etiqueta(u) +
            (u.tipo === 'golememboscada' ? ' embosca a ' : ' carga contra ') +
            etiqueta(t) + '.');
          danarFormula(state, u, t, CLASSES[u.tipo].poderHabilidad,
            hab.nombre);
        }
      }
      u.enfriamiento = hab.enfriamiento;
      u.enfriamientoRecien = true; // 8.6: espera completa, ver pasarTurno
      state.attackedUnitId = u.id;
      // Orden libre de verdad (7.3): la habilidad cuenta como el
      // ataque de la activación. Si la unidad aún no se movió,
      // todavía puede moverse (o Pasar a su defensa); la fase de
      // defensa solo se abre al completar mover+habilidad.
      var resultadoHab = null;
      if (activacionCompleta(state, u)) {
        resultadoHab = entrarFaseDefensa(state, u, facingHab);
      } else {
        if ([0, 1, 2, 3].indexOf(facingHab) >= 0) u.facing = facingHab;
        state.undo = null;
        revisarVictoria(state);
        if (state.winner === null) {
          state.log.push(etiqueta(u) +
            ' ✓ Fase de ataque confirmada (habilidad): aún puede moverse o terminar su turno.');
        }
      }
      return { ok: true,
        defensaPendiente: !!(resultadoHab && resultadoHab.defensaPendiente),
        unitId: u.id };
    }
    return { ok: false, error: 'Acción desconocida.' };
  }

  // ---- IA: despliega en formación, respeta recuperación y busca flanco/espalda ----
  // 8.7 (Luis): la IA no trae personajes especiales al inicio.
  // Arranca solo con piezas básicas y sube con el usuario:
  // conforme él sube de nivel (Novato -> Gladiador -> Veterano
  // -> Campeón -> Leyenda) y desbloquea piezas, la IA va
  // metiendo avanzadas y luego élite, en ese orden, prefiriendo
  // las que el propio usuario ya desbloqueó. Sin progreso
  // (partida nueva, invitado, pruebas) = etapa 0, solo básicas.
  // progreso: número 0..4, o { nivel: nombre|número,
  // puntosRanking: n, desbloqueadas: [tipos], gold: bool }.
  var NIVELES_USUARIO = ['Novato', 'Gladiador', 'Veterano', 'Campeón',
    'Leyenda de la arena'];
  function etapaIA(progreso) {
    var etapa = 0;
    if (typeof progreso === 'number') etapa = progreso;
    else if (progreso && typeof progreso === 'object') {
      if (typeof progreso.nivel === 'number') etapa = progreso.nivel;
      else if (progreso.nivel) {
        var i = NIVELES_USUARIO.indexOf(progreso.nivel);
        if (i >= 0) etapa = i;
      }
      var pts = +progreso.puntosRanking || 0;
      var porPuntos = pts >= 2500 ? 4 : pts >= 1500 ? 3 :
        pts >= 800 ? 2 : pts >= 300 ? 1 : 0;
      etapa = Math.max(etapa, porPuntos);
      var n = (progreso.desbloqueadas || []).filter(function (t) {
        return AVANZADAS.indexOf(t) >= 0 || ELITES.indexOf(t) >= 0;
      }).length;
      var porDesbloqueos = n >= 10 ? 4 : n >= 7 ? 3 : n >= 4 ? 2 :
        n >= 1 ? 1 : 0;
      etapa = Math.max(etapa, porDesbloqueos);
      if (progreso.gold) etapa = Math.max(etapa, 2);
    }
    return Math.max(0, Math.min(4, Math.floor(etapa) || 0));
  }
  // Cuántas piezas no básicas mete la IA según etapa y dificultad.
  function noBasicasIA(dificultad, tamano, etapa) {
    if (tamano <= 6) {
      if (dificultad === 'dificil') return etapa >= 2 ? 1 : 0;
      if (dificultad === 'normal') return etapa >= 3 ? 1 : 0;
      return 0;
    }
    if (dificultad === 'facil') return etapa >= 3 ? 1 : 0;
    if (dificultad === 'dificil') return [0, 1, 2, 3, 3][etapa];
    return [0, 1, 2, 2, 3][etapa];
  }
  function equipoIA(dificultad, tamano, progreso) {
    tamano = tamano || TAMANO_EQUIPO;
    if (['facil', 'normal', 'dificil'].indexOf(dificultad) < 0) {
      dificultad = 'normal';
    }
    // Base siempre básica (hueste inicial), en toda dificultad.
    var equipos = tamano <= 6 ? {
      facil: ['caballero', 'caballero', 'arquero', 'clerigo', 'asesino', 'piromante'],
      normal: ['caballero', 'caballero', 'arquero', 'clerigo', 'asesino', 'mago'],
      dificil: ['caballero', 'caballero', 'arquero', 'clerigo', 'encantadora', 'piromante']
    } : {
      facil: ['caballero', 'caballero', 'arquero', 'clerigo', 'asesino',
        'piromante', 'encantadora', 'golem', 'mago', 'arquero'],
      normal: ['caballero', 'caballero', 'arquero', 'mago', 'clerigo',
        'golem', 'asesino', 'encantadora', 'piromante', 'caballero'],
      dificil: ['caballero', 'caballero', 'caballero', 'arquero', 'arquero',
        'mago', 'clerigo', 'golem', 'asesino', 'encantadora']
    };
    var equipo = equipos[dificultad].slice();
    var etapa = etapaIA(progreso);
    var cuantas = noBasicasIA(dificultad, tamano, etapa);
    if (!cuantas) return equipo;
    var desbloqueadas = (progreso && progreso.desbloqueadas) || [];
    // Bolsa por nivel: primero las que el usuario ya desbloqueó.
    function bolsa(tipos) {
      return tipos.filter(function (t) {
        return desbloqueadas.indexOf(t) >= 0;
      }).concat(tipos.filter(function (t) {
        return desbloqueadas.indexOf(t) < 0;
      }));
    }
    var avanzadas = bolsa(['torrerayo', 'golemlodo', 'torrebarrera',
      'golememboscada', 'furgon', 'espiritu']);
    var elites = bolsa(['jinete', 'bruja', 'golemhielo',
      'dragontirano', 'dragon']);
    // Orden de entrada: avanzada, élite (desde etapa 2), avanzada…
    var secuencia = ['avanzada', 'elite', 'avanzada', 'elite'];
    var entran = [];
    for (var k = 0; k < secuencia.length && entran.length < cuantas; k++) {
      if (secuencia[k] === 'elite' && etapa < 2) continue;
      var fuente = secuencia[k] === 'elite' ? elites : avanzadas;
      var tipo = fuente.filter(function (t) {
        return entran.indexOf(t) < 0;
      })[0];
      if (tipo) entran.push(tipo);
    }
    // Salen piezas básicas de apoyo; nunca el núcleo (Jaguar,
    // Ticitl, Guardián de Piedra) ni se rompen los límites.
    var salen = ['piromante', 'encantadora', 'asesino', 'mago',
      'arquero', 'piromante', 'encantadora', 'asesino'];
    entran.forEach(function (tipo) {
      for (var j = 0; j < salen.length; j++) {
        var idx = equipo.lastIndexOf(salen[j]);
        if (idx >= 0) { equipo[idx] = tipo; return; }
      }
    });
    return equipo;
  }
  function despliegueIA(equipo, team, dificultad, mapa) {
    return formacion(dificultad === 'dificil' ? 'ofensiva' :
      (dificultad === 'facil' ? 'equilibrada' : 'defensiva'), equipo, team, mapa);
  }
  function mejorFrente(state, u) {
    var enemigos = state.units.filter(function (o) { return o.vivo && o.team !== u.team; });
    if (!enemigos.length) return u.facing;
    enemigos.sort(function (a, b) { return distancia(u, a) - distancia(u, b); });
    return direccionHacia(u, enemigos[0]);
  }
  // La IA también pasa por la fase de defensa obligatoria: elige
  // mirar hacia el enemigo más cercano y confirma.
  function terminarTurnoIA(state, team, u) {
    if (state.winner !== null || state.turn !== team) return { ok: true };
    if (!state.defensaPendienteId) {
      var r = aplicarAccion(state, team,
        { type: 'endTurn', unitId: u ? u.id : undefined });
      if (!r.ok) return r;
      if (state.winner !== null || state.turn !== team) return r;
    }
    var defensora = unidad(state, state.defensaPendienteId) || u;
    return aplicarAccion(state, team, { type: 'defensa',
      unitId: defensora.id, facing: mejorFrente(state, defensora) });
  }
  function turnoIA(state, dificultad) {
    if (state.winner !== null) return { ok: false, error: 'La partida ya terminó.' };
    var team = state.turn;
    var mias = state.units.filter(function (u) { return u.team === team && listaParaActuar(u); });
    if (!mias.length) return aplicarAccion(state, team, { type: 'endTurn' });
    if (dificultad === 'facil' && Math.random() < 0.5) {
      var elegida = mias[Math.floor(Math.random() * mias.length)];
      var casillas = casillasMovimiento(state, elegida);
      if (casillas.length) {
        var destino = casillas[Math.floor(Math.random() * casillas.length)];
        aplicarAccion(state, team, { type: 'move', unitId: elegida.id, x: destino.x, y: destino.y });
      }
      return terminarTurnoIA(state, team, elegida);
    }
    var enemigos = state.units.filter(function (u) { return u.vivo && u.team !== team; });
    var mejor = null;
    mias.forEach(function (u) {
      var clase = CLASSES[u.tipo];
      var posiciones = [{ x: u.x, y: u.y }].concat(casillasMovimiento(state, u));
      posiciones.forEach(function (pos) {
        var ox = u.x, oy = u.y; u.x = pos.x; u.y = pos.y;
        state.units.forEach(function (o) {
          // v6.5: la cura de Ticitl es global; un aliado herido es
          // candidato esté donde esté, sin distancia ni visión.
          var esCuraGlobal = !!clase.cura && o.team === team && o.hp < o.maxHp;
          if (!o.vivo || (o.id === u.id && !clase.cura &&
              u.tipo !== 'torrebarrera')) return;
          if (!esCuraGlobal &&
              distancia(u, o) > clase.alcance + (enTorre(state, u) ? 1 : 0)) return;
          // 8.13: la IA tampoco apunta en diagonal con la maga.
          if (u.tipo === 'bruja' && o.team !== team &&
              o.x !== u.x && o.y !== u.y) return;
          if (!esCuraGlobal && distancia(u, o) > 1 &&
              !lineaVision(state, u, o)) return;
          var score = null;
          if (o.team !== team) {
            if (clase.sinDanoDirecto && u.tipo !== 'golemhielo') return;
            var prev = vistaPreviaAtaque(state, u, o);
            // 8.12: el área pega a todos; la IA descuenta el
            // fuego amigo de su propio patrón.
            var fuegoAmigo = (prev.victimasArea || []).filter(function (id) {
              var v = unidad(state, id);
              return v && v.team === team;
            }).length;
            score = u.tipo === 'golemhielo'
              ? 26 + (o.maxHp - o.hp) * 0.3
              : prev.dano * 2 - fuegoAmigo * 30 + (o.hp <= prev.dano ? 60 : 0) +
                (prev.posicion === 'espalda' ? 18 :
                  (prev.posicion === 'flanco' ? 8 : 0)) +
                (o.maxHp - o.hp) * 0.4;
          } else if (u.tipo === 'encantadora' && o.id !== u.id) {
            score = 14 + CLASSES[o.tipo].poder * 0.7 +
              (o.recuperacion > 0 || o.paralizado > 0 ? 10 : 0);
          } else if (u.tipo === 'torrebarrera') {
            score = 16;
          } else if (clase.cura && o.hp < o.maxHp) {
            // Cura global: vale por todos los aliados heridos del tablero.
            score = aliadosCuraGlobal(state, u).reduce(function (suma, a) {
              return suma + Math.min(clase.cura, a.maxHp - a.hp);
            }, 0) * 2 + 12;
          }
          if (score !== null && (!mejor || score > mejor.score)) {
            mejor = { score: score, unitId: u.id, ability: false,
              move: (pos.x === ox && pos.y === oy) ? null : { x: pos.x, y: pos.y },
              targetId: o.id };
          }
        });
        if (u.enfriamiento <= 0 && (dificultad !== 'normal' || Math.random() >= 0.3)) {
          var candidatos = [];
          if (['golem', 'asesino', 'torrebarrera', 'golemlodo'].indexOf(u.tipo) >= 0) {
            var enPatronIA = function (o) {
              return u.tipo === 'asesino'
                ? Math.abs(o.x - u.x) + Math.abs(o.y - u.y) === 1
                : Math.abs(o.x - u.x) <= 1 && Math.abs(o.y - u.y) <= 1;
            };
            var n = state.units.filter(function (o) {
              return o.vivo && o.team !== team && enPatronIA(o);
            }).length;
            var nAliadosArea = u.tipo === 'torrebarrera' ? 0 :
              state.units.filter(function (o) {
                return o.vivo && o.team === team && o.id !== u.id &&
                  enPatronIA(o);
              }).length;
            if (n || u.tipo === 'torrebarrera') candidatos.push({
              targetId: null,
              score: u.tipo === 'torrebarrera' ? 18 + n * 6
                : CLASSES[u.tipo].poderHabilidad * n - nAliadosArea * 34 + 16 });
          } else {
            objetivosHabilidad(state, u).forEach(function (o) {
              var danoHab = CLASSES[u.tipo].poderHabilidad || 0;
              var score = u.tipo === 'clerigo'
                ? aliadosCuraGlobal(state, u).reduce(function (suma, a) {
                    return suma + Math.min(CLASSES.clerigo.curaHabilidad,
                      a.maxHp - a.hp);
                  }, 0) * 2 + 16
                : u.tipo === 'encantadora'
                  ? 22 + CLASSES[o.tipo].poder * 0.6 +
                    (o.recuperacion > 0 || o.paralizado > 0 ? 24 : 0)
                  : u.tipo === 'golemhielo'
                    ? 30 + (o.maxHp - o.hp) * 0.3
                    : danoHab * 1.4 + (o.hp <= danoHab ? 80 : 0) +
                      (o.maxHp - o.hp) * 0.4 + 16;
              candidatos.push({ targetId: o.id, score: score });
            });
          }
          candidatos.forEach(function (c) {
            if (!mejor || c.score > mejor.score) {
              mejor = { score: c.score, unitId: u.id, ability: true,
                move: (pos.x === ox && pos.y === oy) ? null : { x: pos.x, y: pos.y },
                targetId: c.targetId };
            }
          });
        }
        if (puedeExplotar(state, u)) {
          var victimasIA = victimasExplosion(state, u);
          var enemigosIA = victimasIA.filter(function (o) { return o.team !== team; });
          var aliadosIA = victimasIA.filter(function (o) { return o.team === team; });
          var scoreExplosion = enemigosIA.length * 95 - aliadosIA.length * 120 - 35;
          if (enemigosIA.length && (!mejor || scoreExplosion > mejor.score)) {
            mejor = { score: scoreExplosion, unitId: u.id, explode: true,
              move: (pos.x === ox && pos.y === oy) ? null : { x: pos.x, y: pos.y },
              targetId: null };
          }
        }
        u.x = ox; u.y = oy;
      });
    });
    if (mejor) {
      if (mejor.move) {
        aplicarAccion(state, team, { type: 'move', unitId: mejor.unitId, x: mejor.move.x, y: mejor.move.y });
      }
      var actor = unidad(state, mejor.unitId);
      if (!actor.vivo || state.winner !== null || state.turn !== team) {
        return { ok: true };
      }
      var resultadoIA = aplicarAccion(state, team, {
        type: mejor.explode ? 'explode' : (mejor.ability ? 'ability' : 'attack'),
        unitId: mejor.unitId, targetId: mejor.targetId,
        facing: mejorFrente(state, actor)
      });
      // Orden libre + fase de defensa: la IA confirma su defensa
      // (mirando al enemigo más cercano) y pasa el turno.
      if (resultadoIA.ok && state.winner === null && state.turn === team) {
        return terminarTurnoIA(state, team, actor);
      }
      return resultadoIA;
    }
    var avance = null;
    mias.forEach(function (u) {
      casillasMovimiento(state, u).forEach(function (pos) {
        var d = Math.min.apply(null, enemigos.map(function (e) {
          return Math.abs(pos.x - e.x) + Math.abs(pos.y - e.y);
        }));
        var actual = Math.min.apply(null, enemigos.map(function (e) { return distancia(u, e); }));
        // Premia quedar a la espalda/flanco del enemigo más cercano
        var cercano = enemigos.slice().sort(function (a, b) {
          return (Math.abs(pos.x - a.x) + Math.abs(pos.y - a.y)) -
                 (Math.abs(pos.x - b.x) + Math.abs(pos.y - b.y));
        })[0];
        var posAtq = posicionAtaque({ x: pos.x, y: pos.y }, cercano);
        var score = (actual - d) * 10 - d +
          (d <= CLASSES[u.tipo].alcance && posAtq === 'espalda' ? 12 : 0) +
          (torreEn(state, pos.x, pos.y) &&
            torreEn(state, pos.x, pos.y).team !== team ? 26 : 0);
        if (!avance || score > avance.score) {
          avance = { score: score, unitId: u.id, x: pos.x, y: pos.y };
        }
      });
    });
    if (avance) {
      aplicarAccion(state, team, { type: 'move', unitId: avance.unitId, x: avance.x, y: avance.y });
      var actor2 = unidad(state, avance.unitId);
      return terminarTurnoIA(state, team, actor2);
    }
    return terminarTurnoIA(state, team, mias[0]);
  }

  // ---- Retos/puzzles tácticos: ganar en X turnos (escenarios propios) ----
  var PUZZLES = [
    { id: 'espalda', nombre: 'Golpe por la espalda', limite: 2,
      desc: 'Elimina al Guardián de Piedra rojo en 2 rondas. Atácalo por la espalda: su Armadura baja 10.',
      objetivo: '1-golem',
      unidades: [
        { team: 0, tipo: 'asesino', x: 3, y: 5, facing: 0 },
        { team: 0, tipo: 'caballero', x: 5, y: 5, facing: 0 },
        { team: 1, tipo: 'golem', x: 4, y: 3, hp: 16, facing: 0 },
        { team: 1, tipo: 'clerigo', x: 6, y: 1, facing: 2 }
      ] },
    { id: 'area', nombre: 'Brasero turquesa', limite: 2,
      desc: 'Elimina a los dos enemigos agrupados en 2 rondas con daño en área.',
      objetivo: null,
      unidades: [
        { team: 0, tipo: 'piromante', x: 4, y: 6, facing: 0 },
        { team: 0, tipo: 'mago', x: 2, y: 6, facing: 0 },
        { team: 1, tipo: 'arquero', x: 4, y: 3, hp: 9, facing: 2 },
        { team: 1, tipo: 'encantadora', x: 4, y: 2, hp: 9, facing: 2 },
        { team: 1, tipo: 'caballero', x: 3, y: 3, hp: 9, facing: 2 }
      ] },
    { id: 'paralisis', nombre: 'Potencia y elimina a Quetzalcóatl', limite: 3,
      desc: 'Potencia a tus aliados con el canto de Xochipilli y elimina a Quetzalcóatl en 3 rondas.',
      objetivo: '1-dragon',
      unidades: [
        { team: 0, tipo: 'encantadora', x: 3, y: 6, facing: 0 },
        { team: 0, tipo: 'caballero', x: 5, y: 6, facing: 0 },
        { team: 0, tipo: 'arquero', x: 1, y: 7, facing: 0 },
        { team: 1, tipo: 'dragon', x: 4, y: 3, hp: 22, facing: 2 },
        { team: 1, tipo: 'bruja', x: 6, y: 1, facing: 2 }
      ] }
  ];
  function crearEscenario(puzzle, semilla) {
    var units = puzzle.unidades.map(function (p) {
      return {
        id: p.team + '-' + p.tipo, team: p.team, tipo: p.tipo, x: p.x, y: p.y,
        facing: p.facing === undefined ? (p.team === 0 ? 0 : 2) : p.facing,
        hp: p.hp || CLASSES[p.tipo].vida, maxHp: CLASSES[p.tipo].vida, vivo: true,
        enfriamiento: 0, enfriamientoRecien: false, veneno: 0,
        ralentizado: false, recuperacion: 0, recuperacionRecien: false,
        paralizado: 0,
        bonoPoder: 0, bonoArmadura: 0, turnosBono: 0
      };
    });
    var state = {
      board: BOARD, mapa: mapaValido(puzzle.mapa),
      obstaculos: MAPAS[mapaValido(puzzle.mapa)].obstaculos.map(function (o) {
        return { x: o.x, y: o.y, tipo: o.tipo };
      }),
      torres: MAPAS[mapaValido(puzzle.mapa)].torres.map(function (t) {
        return { x: t.x, y: t.y, team: null };
      }),
      puntosTorres: [0, 0],
      units: units, turn: 0, primerJugador: 0, turnNumber: 1,
      tamano: units.filter(function (u) { return u.team === 0; }).length,
      limiteTurnos: puzzle.limite, puzzle: puzzle.id, objetivo: puzzle.objetivo,
      movedUnitId: null, attackedUnitId: null, defensaPendienteId: null, undo: null, winner: null, repeticiones: {},
      pasesSeguidos: 0, primerEquipoPase: null,
      rng: (semilla || 1234567) >>> 0,
      log: ['🧩 Reto: ' + puzzle.nombre + '. ' + puzzle.desc]
    };
    registrarRepeticion(state);
    return state;
  }

  var api = {
    NOMBRE_JUEGO: NOMBRE_JUEGO, HISTORIAS: HISTORIAS,
    BOARD: BOARD, CLASSES: CLASSES, ORDEN: ORDEN, ESPECIALES: ESPECIALES, TODAS: TODAS,
    BASICAS: BASICAS, AVANZADAS: AVANZADAS, ELITES: ELITES,
    NIVELES_USUARIO: NIVELES_USUARIO, etapaIA: etapaIA,
    TAMANO_EQUIPO: TAMANO_EQUIPO, EQUIPO_CLASICO: EQUIPO_CLASICO, DIRS: DIRS,
    LIMITES: LIMITES, limiteClase: limiteClase, conteoEquipo: conteoEquipo,
    errorEquipo: errorEquipo, ajustarEquipo: ajustarEquipo,
    bandejaFormacion: bandejaFormacion,
    errorColocarFormacion: errorColocarFormacion,
    ajustarFormacion: ajustarFormacion, espejarDespliegue: espejarDespliegue,
    NOMBRES_DIR: NOMBRES_DIR, equipoValido: equipoValido, enZona: enZona,
    despliegueValido: despliegueValido, casillaDespliegue: casillaDespliegue,
    formacion: formacion,
    despliegueAleatorio: despliegueAleatorio, crearPartida: crearPartida,
    unidad: unidad, enCasilla: enCasilla, distancia: distancia,
    listaParaActuar: listaParaActuar, indicadoresTurno: indicadoresTurno,
    esInmovil: esInmovil,
    posicionAtaque: posicionAtaque,
    vistaPreviaAtaque: vistaPreviaAtaque, casillasMovimiento: casillasMovimiento,
    objetivos: objetivos, objetivosHabilidad: objetivosHabilidad,
    casillasAtaque: casillasAtaque, danoCasillaVacia: danoCasillaVacia,
    PATRONES_AREA: PATRONES_AREA, patronArea: patronArea,
    patronEspecial: patronEspecial, descripcionAtaque: descripcionAtaque,
    casillasPatronEspecial: casillasPatronEspecial,
    casillasPatron: casillasPatron, victimasPatron: victimasPatron,
    enAreaAtaque: enAreaAtaque, esAdyacente: esAdyacente,
    probabilidadBloqueo: probabilidadBloqueo,
    TABLA_BLOQUEO: TABLA_BLOQUEO,
    fasesActivacion: fasesActivacion,
    esDanoVerdadero: esDanoVerdadero,
    danoPatron: danoPatron,
    victimasCasillaVacia: victimasCasillaVacia,
    habilidadLista: habilidadLista, aplicarAccion: aplicarAccion,
    danoFormula: danoFormula, calculoDano: calculoDano,
    bonosPoder: bonosPoder, bonosArmadura: bonosArmadura,
    FORMULA_DANO: FORMULA_DANO,
    TABLA_PODER_ARMADURA: TABLA_PODER_ARMADURA,
    aliadosEnAreaCura: aliadosEnAreaCura,
    aliadosCuraGlobal: aliadosCuraGlobal,
    equipoIA: equipoIA, despliegueIA: despliegueIA, turnoIA: turnoIA, etiqueta: etiqueta,
    PUZZLES: PUZZLES, crearEscenario: crearEscenario,
    MAPAS: MAPAS, ORDEN_MAPAS: ORDEN_MAPAS, mapaValido: mapaValido,
    FILAS_TABLERO: FILAS_TABLERO, enTablero: enTablero,
    esJugable: esJugable, esRecortada: esRecortada,
    obstaculoEn: obstaculoEn, casillasJugables: casillasJugables,
    conteoPorFila: conteoPorFila,
    torreEn: torreEn, enTorre: enTorre, lineaVision: lineaVision,
    alcanceEfectivo: alcanceEfectivo, alcanceEspecial: alcanceEspecial,
    PASES_PARA_RENDICION: PASES_PARA_RENDICION,
    VIDA_PARA_EXPLOTAR: VIDA_PARA_EXPLOTAR,
    DANO_EXPLOSION: DANO_EXPLOSION, puedeExplotar: puedeExplotar,
    casillasExplosion: casillasExplosion,
    victimasExplosion: victimasExplosion
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.TacticsGame = api;
})(typeof window !== 'undefined' ? window : globalThis);
