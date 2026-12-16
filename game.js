// Tactics Arena (recreación con mecánicas clásicas, arte y código propios)
// Lógica pura: app, servidor y pruebas. 10 unidades, despliegue libre,
// frente (facing), probabilidad de impacto por armadura, recuperación.
(function (global) {
  'use strict';
  var BOARD = 8;
  var TAMANO_EQUIPO = 10;
  // Direcciones: 0 norte (-y), 1 este (+x), 2 sur (+y), 3 oeste (-x)
  var DIRS = [{ x: 0, y: -1 }, { x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }];
  var NOMBRES_DIR = ['norte', 'este', 'sur', 'oeste'];

  var CLASSES = {
    caballero: { nombre: 'Guerrero Jaguar', icono: '🐆', limite: 3, limiteRapida: 2, vida: 36, movimiento: 3, alcance: 1, dano: 11,
      tipoAtaque: 'fisico', armaduraFisica: 5, armaduraMagica: 1, bloqueo: 25, recuperacion: 2,
      desc: 'Ocelopilli: piel de jaguar, macuahuitl y escudo chimalli; equilibrado cuerpo a cuerpo.',
      habilidad: { nombre: 'Zarpazo del jaguar', enfriamiento: 3, desc: 'Golpe de macuahuitl cuerpo a cuerpo de 17 de daño.' } },
    arquero: { nombre: 'Guerrero Águila', icono: '🦅', limite: 2, limiteRapida: 1, vida: 21, movimiento: 3, alcance: 4, dano: 8,
      tipoAtaque: 'fisico', armaduraFisica: 1, armaduraMagica: 1, recuperacion: 1,
      desc: 'Cuauhpilli: casco de águila y arco de largo alcance, poca vida, se recupera rápido.',
      habilidad: { nombre: 'Flecha del sol', enfriamiento: 2, desc: 'Disparo en línea recta, alcance 5, 12 de daño.' } },
    mago: { nombre: 'Nahual de Tezcatlipoca', icono: '🪞', limite: 2, limiteRapida: 1, vida: 19, movimiento: 2, alcance: 2, dano: 12,
      tipoAtaque: 'magico', armaduraFisica: 0, armaduraMagica: 4, recuperacion: 2,
      desc: 'Espejo de obsidiana humeante: daño mágico alto a distancia media, resistente a la magia.',
      habilidad: { nombre: 'Espejo humeante', enfriamiento: 3, desc: '11 de daño al enemigo elegido y 5 a los enemigos junto a él.' } },
    clerigo: { nombre: 'Ticitl de Xochiquetzal', icono: '🌺', limite: 1, limiteRapida: 1, vida: 23, movimiento: 3, alcance: 2, dano: 4, cura: 11,
      tipoAtaque: 'magico', armaduraFisica: 1, armaduraMagica: 3, recuperacion: 2,
      desc: 'Curandera de flores y hierbas: la única que cura aliados.',
      habilidad: { nombre: 'Flores que sanan', enfriamiento: 2, desc: 'Cura 21 de vida a un aliado (o a sí misma).' } },
    golem: { nombre: 'Guardián de Piedra', icono: '🗿', limite: 2, limiteRapida: 1, vida: 54, movimiento: 2, alcance: 1, dano: 12,
      tipoAtaque: 'fisico', armaduraFisica: 7, armaduraMagica: 0, bloqueo: 20, recuperacion: 3,
      desc: 'Piedra tallada con serpientes, como Coatlicue menor: mucha vida, lento.',
      habilidad: { nombre: 'Temblor de la tierra', enfriamiento: 3, desc: '8 de daño a todos los enemigos pegados al guardián.' } },
    asesino: { nombre: 'Itzpapálotl', icono: '🦋', limite: 2, limiteRapida: 1, vida: 17, movimiento: 4, alcance: 1, dano: 10,
      tipoAtaque: 'fisico', armaduraFisica: 1, armaduraMagica: 1, recuperacion: 1,
      desc: 'Mariposa de obsidiana: rápida, ideal por la espalda; golpea a varios pegados.',
      habilidad: { nombre: 'Alas de obsidiana', enfriamiento: 3, desc: '9 de daño a TODOS los enemigos pegados a Itzpapálotl.' } },
    piromante: { nombre: 'Xiuhtecuhtli', icono: '🔥', limite: 2, limiteRapida: 1, vida: 20, movimiento: 2, alcance: 3, dano: 9,
      tipoAtaque: 'magico', armaduraFisica: 0, armaduraMagica: 2, recuperacion: 2,
      desc: 'Señor del fuego y del brasero: llamas turquesa en área a distancia.',
      habilidad: { nombre: 'Brasero turquesa', enfriamiento: 3, desc: '8 de daño al enemigo elegido y a los enemigos junto a él.' } },
    encantadora: { nombre: 'Xochipilli', icono: '🌼', limite: 1, limiteRapida: 1, vida: 20, movimiento: 3, alcance: 3, dano: 6,
      tipoAtaque: 'magico', armaduraFisica: 0, armaduraMagica: 4, recuperacion: 2,
      desc: 'Príncipe de las flores: su canto paraliza enemigos y los deja sin actuar.',
      habilidad: { nombre: 'Canto de flores', enfriamiento: 3, desc: '3 de daño a alcance 3 y el enemigo queda paralizado su próximo turno.' } },
    // ---- Piezas especiales (se ganan en eventos) ----
    dragon: { nombre: 'Quetzalcóatl', icono: '🐍', limite: 1, limiteRapida: 1, vida: 40, movimiento: 4, alcance: 2, dano: 11, especial: true, vuela: true,
      tipoAtaque: 'magico', armaduraFisica: 3, armaduraMagica: 3, bloqueo: 10, recuperacion: 3,
      desc: 'Serpiente emplumada: vuela sobre las unidades, sin que la bloqueen.',
      habilidad: { nombre: 'Aliento de viento', enfriamiento: 3, desc: '12 de daño en línea recta a todos los enemigos hasta 3 casillas.' } },
    bruja: { nombre: 'Mictecacíhuatl', icono: '💀', limite: 1, limiteRapida: 1, vida: 18, movimiento: 3, alcance: 3, dano: 7, especial: true,
      tipoAtaque: 'magico', armaduraFisica: 0, armaduraMagica: 5, recuperacion: 2,
      desc: 'Señora del Mictlán: maldición en línea y veneno.',
      habilidad: { nombre: 'Maldición del Mictlán', enfriamiento: 3, desc: 'En línea recta hasta 3: 5 de daño y veneno (5 por turno, 2 turnos) a los enemigos en la línea.' } },
    golemhielo: { nombre: 'Tláloc', icono: '🌧', limite: 1, limiteRapida: 1, vida: 46, movimiento: 2, alcance: 1, dano: 11, especial: true,
      tipoAtaque: 'fisico', armaduraFisica: 6, armaduraMagica: 2, bloqueo: 15, recuperacion: 3,
      desc: 'Señor de la lluvia: mucha vida y tormenta que frena.',
      habilidad: { nombre: 'Tormenta de Tláloc', enfriamiento: 3, desc: '6 de daño a alcance 2 y el enemigo se mueve 2 casillas menos en su próximo turno.' } },
    jinete: { nombre: 'Xólotl', icono: '🐕', limite: 1, limiteRapida: 1, vida: 29, movimiento: 4, alcance: 1, dano: 10, especial: true,
      tipoAtaque: 'fisico', armaduraFisica: 3, armaduraMagica: 1, bloqueo: 10, recuperacion: 2,
      desc: 'Sobre su xoloitzcuintle: rápido, carga contra el enemigo.',
      habilidad: { nombre: 'Carga del xolo', enfriamiento: 3, desc: 'Se lanza junto a un enemigo a distancia 2 a 4 y le hace 14 de daño.' } }
  };
  var ORDEN = ['caballero', 'arquero', 'mago', 'clerigo', 'golem', 'asesino', 'piromante', 'encantadora'];
  var ESPECIALES = ['dragon', 'bruja', 'golemhielo', 'jinete'];
  var TODAS = ORDEN.concat(ESPECIALES);
  var EQUIPO_CLASICO = ORDEN.concat(['dragon', 'jinete']);

  // Límites de repetición por clase según su poder/habilidad (regla clásica):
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
  // Zona de despliegue: equipo 0 filas 5-7, equipo 1 filas 0-2
  function enZona(team, x, y) {
    return x >= 0 && x < BOARD && (team === 0 ? (y >= 5 && y < BOARD) : (y >= 0 && y <= 2));
  }
  function despliegueValido(equipo, despliegue, team, tamano) {
    tamano = tamano || (equipo && equipo.length) || TAMANO_EQUIPO;
    if (!equipoValido(equipo, tamano) || !Array.isArray(despliegue) ||
        despliegue.length !== tamano) return false;
    var conteoEquipoD = conteoEquipo(equipo), conteoDesp = {}, celdas = {};
    var ok = despliegue.every(function (p) {
      if (!p || !CLASSES[p.tipo]) return false;
      conteoDesp[p.tipo] = (conteoDesp[p.tipo] || 0) + 1;
      if (conteoDesp[p.tipo] > (conteoEquipoD[p.tipo] || 0)) return false;
      if (!Number.isInteger(p.x) || !Number.isInteger(p.y) || !enZona(team, p.x, p.y)) return false;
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
  var SLOTS_FORMACION = {
    equilibrada: [[1,6],[2,5],[3,6],[4,5],[5,6],[6,5],[0,7],[2,7],[5,7],[7,7]],
    defensiva:   [[1,7],[2,6],[3,7],[4,6],[5,7],[6,6],[0,6],[3,5],[4,5],[7,6]],
    ofensiva:    [[0,5],[1,5],[2,5],[3,5],[4,5],[5,5],[6,5],[7,5],[2,6],[5,6]]
  };
  function formacion(nombre, equipo, team) {
    var slots = SLOTS_FORMACION[nombre] || SLOTS_FORMACION.equilibrada;
    // Tanques al frente en defensiva/equilibrada: ordena por vida en ofensiva al revés
    var tipos = equipo.slice();
    if (nombre === 'ofensiva') {
      tipos.sort(function (a, b) { return CLASSES[b].movimiento - CLASSES[a].movimiento; });
    }
    return tipos.map(function (tipo, i) {
      var p = slots[i % slots.length];
      return {
        tipo: tipo,
        x: team === 0 ? p[0] : BOARD - 1 - p[0],
        y: team === 0 ? p[1] : BOARD - 1 - p[1],
        facing: team === 0 ? 0 : 2
      };
    });
  }
  function despliegueAleatorio(equipo, team, semilla) {
    var rng = semilla || Math.floor(Math.random() * 1e9);
    function rnd() { rng = (rng * 1103515245 + 12345) % 2147483648; return rng / 2147483648; }
    var celdas = [];
    for (var y = 0; y < BOARD; y++) for (var x = 0; x < BOARD; x++) {
      if (enZona(team, x, y)) celdas.push({ x: x, y: y });
    }
    for (var i = celdas.length - 1; i > 0; i--) {
      var j = Math.floor(rnd() * (i + 1));
      var t = celdas[i]; celdas[i] = celdas[j]; celdas[j] = t;
    }
    return equipo.map(function (tipo, i) {
      return { tipo: tipo, x: celdas[i].x, y: celdas[i].y, facing: team === 0 ? 0 : 2 };
    });
  }

  // Aplica una formación guardada (quizá de una versión anterior, con
  // piezas repetidas sobre el límite o casillas inválidas) al equipo
  // actual sin romper: conserva posiciones válidas por orden y rellena
  // el resto con la formación equilibrada.
  function ajustarFormacion(guardada, equipo, team, tamano) {
    tamano = tamano || (equipo && equipo.length) || TAMANO_EQUIPO;
    var base = formacion('equilibrada', equipo, team);
    if (!Array.isArray(guardada)) return base;
    var usadas = {}, resultado = [];
    equipo.forEach(function (tipo, i) {
      var p = guardada[i];
      if (p && Number.isInteger(p.x) && Number.isInteger(p.y) &&
          enZona(team, p.x, p.y) && !usadas[p.x + ',' + p.y]) {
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
        despliegueAleatorio(equipo, team, 42).filter(function (b) {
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
    var units = [];
    [0, 1].forEach(function (team) {
      var desp = despliegues && despliegueValido(equipos[team], despliegues[team], team, tamano)
        ? despliegues[team] : formacion('equilibrada', equipos[team], team);
      var totales = conteoEquipo(equipos[team]), vistos = {};
      desp.forEach(function (p) {
        vistos[p.tipo] = (vistos[p.tipo] || 0) + 1;
        units.push({
          id: team + '-' + p.tipo + '-' + vistos[p.tipo],
          numero: vistos[p.tipo], repetida: totales[p.tipo] > 1,
          team: team, tipo: p.tipo, x: p.x, y: p.y,
          facing: p.facing === undefined ? (team === 0 ? 0 : 2) : p.facing,
          hp: CLASSES[p.tipo].vida, maxHp: CLASSES[p.tipo].vida, vivo: true,
          enfriamiento: 0, veneno: 0, ralentizado: false,
          recuperacion: 0, paralizado: 0
        });
      });
    });
    var state = {
      board: BOARD, units: units, turn: 0, turnNumber: 1, tamano: tamano,
      limiteTurnos: opciones.limiteTurnos || 80,
      movedUnitId: null, undo: null, winner: null, repeticiones: {},
      rng: (semilla || Math.floor(Math.random() * 2147483646) + 1) >>> 0,
      log: []
    };
    // Primer jugador: al azar (regla clásica) o fijo si se pide
    state.turn = opciones.primerJugador === 'azar'
      ? (tirar(state) < 0.5 ? 0 : 1)
      : (opciones.primerJugador === 1 ? 1 : 0);
    state.primerJugador = state.turn;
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

  // Posición del atacante respecto al frente del objetivo
  function posicionAtaque(atacante, objetivo) {
    var dx = Math.sign(atacante.x - objetivo.x), dy = Math.sign(atacante.y - objetivo.y);
    var frente = DIRS[objetivo.facing];
    if (dx === frente.x && dy === frente.y) return 'frente';
    if (dx === -frente.x && dy === -frente.y) return 'espalda';
    return 'flanco';
  }
  function vistaPreviaAtaque(state, atacante, objetivo) {
    var ca = CLASSES[atacante.tipo], co = CLASSES[objetivo.tipo];
    if (objetivo.team === atacante.team) {
      return { esCura: true, dano: -Math.min(ca.cura || 0, objetivo.maxHp - objetivo.hp),
        acierto: 100, critico: 0, posicion: 'aliado', tipoAtaque: ca.tipoAtaque, armadura: 0 };
    }
    var pos = posicionAtaque(atacante, objetivo);
    var mult = pos === 'espalda' ? 1.35 : (pos === 'flanco' ? 1.15 : 0.85);
    var armadura = ca.tipoAtaque === 'magico' ? co.armaduraMagica : co.armaduraFisica;
    var dist = distancia(atacante, objetivo);
    var acierto = 92 - armadura * 4 +
      (pos === 'espalda' ? 18 : (pos === 'flanco' ? 9 : 0)) -
      Math.max(0, dist - 1) * 3;
    acierto = Math.max(35, Math.min(98, acierto));
    return {
      esCura: false, dano: Math.max(1, Math.round(ca.dano * mult)),
      danoCritico: Math.max(1, Math.round(ca.dano * mult * 1.5)),
      acierto: acierto, critico: pos === 'espalda' ? 20 : 10,
      posicion: pos, tipoAtaque: ca.tipoAtaque, armadura: armadura,
      bloqueo: pos === 'frente' ? (co.bloqueo || 0) : 0,
      danoBloqueado: Math.max(1, Math.round(ca.dano * mult / 2))
    };
  }

  function casillasMovimiento(state, u) {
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
        var ocupada = !!enCasilla(state, nx, ny);
        if (ocupada && !CLASSES[u.tipo].vuela) return;
        var nodo = { x: nx, y: ny, d: c.d + 1, camino: c.camino.concat([{ x: nx, y: ny }]) };
        vistos[k] = nodo;
        if (!ocupada) res.push(nodo);
        cola.push(nodo);
      });
    }
    return res;
  }

  function objetivos(state, u) {
    var alcance = CLASSES[u.tipo].alcance;
    return state.units.filter(function (o) {
      if (!o.vivo || o.id === u.id || distancia(u, o) > alcance) return false;
      if (o.team !== u.team) return true;
      return !!CLASSES[u.tipo].cura && o.hp < o.maxHp;
    });
  }
  function objetivosHabilidad(state, u) {
    if (u.enfriamiento > 0) return [];
    return state.units.filter(function (o) {
      if (!o.vivo) return false;
      var d = distancia(u, o);
      switch (u.tipo) {
        case 'caballero': return o.team !== u.team && d <= 1;
        case 'asesino': return false; // danza de dagas: sin objetivo único
        case 'arquero':
          return o.team !== u.team && (o.x === u.x || o.y === u.y) && d >= 1 && d <= 5;
        case 'mago': return o.team !== u.team && d <= 2;
        case 'piromante': case 'encantadora': return o.team !== u.team && d <= 3;
        case 'clerigo': return o.team === u.team && o.hp < o.maxHp && d <= 2;
        case 'dragon': case 'bruja':
          return o.team !== u.team && (o.x === u.x || o.y === u.y) && d >= 1 && d <= 3;
        case 'golemhielo': return o.team !== u.team && d <= 2;
        case 'jinete':
          if (o.team === u.team || d < 2 || d > 4) return false;
          return DIRS.some(function (dir) {
            var cx = o.x + dir.x, cy = o.y + dir.y;
            return cx >= 0 && cy >= 0 && cx < BOARD && cy < BOARD && !enCasilla(state, cx, cy);
          });
        case 'golem': return false;
        default: return false;
      }
    });
  }
  function habilidadLista(state, u) {
    if (u.enfriamiento > 0 || !listaParaActuar(u)) return false;
    if (u.tipo === 'golem' || u.tipo === 'asesino') {
      return state.units.some(function (o) {
        return o.vivo && o.team !== u.team && distancia(u, o) <= 1;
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
    if (state.winner === 'empate') return;
    [0, 1].forEach(function (t) {
      if (!state.units.some(function (u) { return u.team === t && u.vivo; })) state.winner = 1 - t;
    });
    if (state.winner !== null) {
      state.log.push('🏆 ¡Victoria del equipo ' + nombreEquipo(state.winner) + '!');
    }
  }
  function direccionHacia(u, o) {
    var dx = o.x - u.x, dy = o.y - u.y;
    if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 1 : 3;
    return dy >= 0 ? 2 : 0;
  }
  function cerrarAccion(state, u, facing) {
    if (facing !== undefined && [0, 1, 2, 3].indexOf(facing) >= 0) u.facing = facing;
    u.recuperacion = CLASSES[u.tipo].recuperacion;
    state.undo = null;
    revisarVictoria(state);
    if (state.winner === null) pasarTurno(state);
  }
  function pasarTurno(state) {
    var saliente = state.turn;
    state.units.forEach(function (u) {
      if (u.team === saliente) {
        u.ralentizado = false;
        if (u.paralizado > 0) u.paralizado--;
      }
    });
    state.turn = 1 - state.turn;
    state.movedUnitId = null;
    state.undo = null;
    state.units.forEach(function (u) {
      if (u.team === state.turn) {
        if (u.enfriamiento > 0) u.enfriamiento--;
        if (u.recuperacion > 0) u.recuperacion--;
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
      state.winner = 'empate';
      state.log.push('🤝 Empate por límite de turnos (' + state.limiteTurnos + ' rondas).');
    }
    if (state.winner === null) registrarRepeticion(state);
    if (state.winner === null) {
      var listas = state.units.filter(function (u) {
        return u.team === state.turn && listaParaActuar(u);
      }).length;
      state.log.push('Turno del equipo ' + nombreEquipo(state.turn) +
        ' (' + listas + ' unidad(es) lista(s)).');
    }
  }

  function aplicarAccion(state, team, accion) {
    if (state.winner !== null) return { ok: false, error: 'La partida ya terminó.' };
    if (!accion || !accion.type) return { ok: false, error: 'Acción inválida.' };
    if (accion.type === 'surrender') {
      state.winner = 1 - team;
      state.log.push('🏳 El equipo ' + nombreEquipo(team) + ' se rinde. ¡Victoria del equipo ' +
        nombreEquipo(state.winner) + '!');
      return { ok: true };
    }
    if (team !== state.turn) return { ok: false, error: 'No es tu turno.' };
    if (accion.type === 'endTurn') {
      var movida = state.movedUnitId ? unidad(state, state.movedUnitId) : null;
      if (!movida && accion.unitId) {
        var defensora = unidad(state, accion.unitId);
        if (defensora && defensora.vivo && defensora.team === team &&
            listaParaActuar(defensora)) movida = defensora;
      }
      if (movida && accion.facing !== undefined &&
          [0, 1, 2, 3].indexOf(accion.facing) >= 0) movida.facing = accion.facing;
      if (movida) {
        movida.recuperacion = CLASSES[movida.tipo].recuperacion;
        state.log.push(etiqueta(movida) + ' queda defendiendo hacia el ' +
          NOMBRES_DIR[movida.facing] + '.');
      }
      state.log.push('El equipo ' + nombreEquipo(team) + ' pasa su turno.');
      pasarTurno(state);
      return { ok: true };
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
      if (state.movedUnitId !== u.id) {
        return { ok: false, error: 'Primero mueve la unidad; luego eliges hacia dónde mira.' };
      }
      if ([0, 1, 2, 3].indexOf(accion.facing) < 0) return { ok: false, error: 'Dirección no válida.' };
      u.facing = accion.facing;
      return { ok: true };
    }
    if (!listaParaActuar(u)) {
      return { ok: false, error: u.paralizado > 0
        ? etiqueta(u) + ' está paralizada este turno.'
        : etiqueta(u) + ' se está recuperando (' + u.recuperacion + ' turno(s)).' };
    }
    if (state.movedUnitId && state.movedUnitId !== u.id) {
      return { ok: false, error: 'Ya moviste otra unidad este turno.' };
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
      state.movedUnitId = u.id;
      state.log.push(etiqueta(u) + ' se mueve y mira al ' + NOMBRES_DIR[u.facing] + '.');
      return { ok: true, camino: pasos };
    }

    if (accion.type === 'attack') {
      var o = unidad(state, accion.targetId);
      if (!o || !o.vivo || o.id === u.id) return { ok: false, error: 'Objetivo no válido.' };
      if (!objetivos(state, u).some(function (t) { return t.id === o.id; })) {
        return { ok: false, error: 'Objetivo fuera de alcance.' };
      }
      var clase = CLASSES[u.tipo];
      var facingFinal = accion.facing !== undefined ? accion.facing : direccionHacia(u, o);
      if (o.team === u.team) {
        var curado = Math.min(clase.cura, o.maxHp - o.hp);
        o.hp += curado;
        state.log.push('✚ ' + etiqueta(u) + ' cura ' + curado + ' a ' + etiqueta(o) + '.');
      } else {
        var prev = vistaPreviaAtaque(state, u, o);
        if (tirar(state) * 100 >= prev.acierto) {
          state.log.push('💨 ' + etiqueta(u) + ' ataca a ' + etiqueta(o) +
            ' por ' + (prev.posicion === 'frente' ? 'el frente' : 'la ' + prev.posicion) +
            ' y FALLA (' + prev.acierto + '% de acierto).');
        } else {
          var critico = tirar(state) * 100 < prev.critico;
          var bloqueado = !critico && prev.bloqueo > 0 && tirar(state) * 100 < prev.bloqueo;
          danar(state, u, o,
            critico ? prev.danoCritico : (bloqueado ? prev.danoBloqueado : prev.dano),
            (prev.posicion === 'frente' ? 'de frente' : 'por la ' + prev.posicion) +
            (critico ? ', ¡CRÍTICO!' : (bloqueado ? ', ¡BLOQUEADO! daño a la mitad' : '')));
        }
      }
      cerrarAccion(state, u, facingFinal);
      return { ok: true };
    }

    if (accion.type === 'ability') {
      var hab = CLASSES[u.tipo].habilidad;
      if (u.enfriamiento > 0) {
        return { ok: false, error: hab.nombre + ' se recarga en ' + u.enfriamiento + ' turno(s).' };
      }
      var facingHab = accion.facing;
      if (u.tipo === 'golem' || u.tipo === 'asesino') {
        var pegados = state.units.filter(function (o2) {
          return o2.vivo && o2.team !== u.team && distancia(u, o2) <= 1;
        });
        if (!pegados.length) return { ok: false, error: 'No hay enemigos pegados.' };
        state.log.push(CLASSES[u.tipo].icono + ' ' + etiqueta(u) + ' usa ' + hab.nombre + '.');
        pegados.forEach(function (o2) { danar(state, u, o2, u.tipo === 'golem' ? 8 : 9); });
      } else {
        var t = unidad(state, accion.targetId);
        if (!t || !objetivosHabilidad(state, u).some(function (x) { return x.id === t.id; })) {
          return { ok: false, error: 'Objetivo no válido para ' + hab.nombre + '.' };
        }
        if (facingHab === undefined) facingHab = direccionHacia(u, t);
        state.log.push(CLASSES[u.tipo].icono + ' ' + etiqueta(u) + ' usa ' + hab.nombre + '.');
        if (u.tipo === 'caballero') danar(state, u, t, 17);
        else if (u.tipo === 'arquero') danar(state, u, t, 12);
        else if (u.tipo === 'clerigo') {
          var curado2 = Math.min(21, t.maxHp - t.hp);
          t.hp += curado2;
          state.log.push('✚ ' + etiqueta(u) + ' cura ' + curado2 + ' a ' + etiqueta(t) + '.');
        } else if (u.tipo === 'mago' || u.tipo === 'piromante') {
          var centro = u.tipo === 'mago' ? 11 : 8;
          var alrededor = u.tipo === 'mago' ? 5 : 8;
          var cx = t.x, cy = t.y;
          danar(state, u, t, centro);
          state.units.filter(function (o2) {
            return o2.vivo && o2.team !== u.team && o2.id !== t.id &&
              Math.abs(o2.x - cx) + Math.abs(o2.y - cy) <= 1;
          }).forEach(function (o2) { danar(state, u, o2, alrededor); });
        } else if (u.tipo === 'encantadora') {
          danar(state, u, t, 3);
          if (t.vivo) {
            t.paralizado = 1;
            state.log.push('🌼 ' + etiqueta(t) + ' queda paralizado por el canto su próximo turno.');
          }
        } else if (u.tipo === 'dragon' || u.tipo === 'bruja') {
          var dx = Math.sign(t.x - u.x), dy = Math.sign(t.y - u.y);
          for (var paso = 1; paso <= 3; paso++) {
            var victima = enCasilla(state, u.x + dx * paso, u.y + dy * paso);
            if (victima && victima.team !== u.team) {
              if (u.tipo === 'dragon') danar(state, u, victima, 12);
              else {
                danar(state, u, victima, 5);
                if (victima.vivo) {
                  victima.veneno = 2;
                  state.log.push('☠ ' + etiqueta(victima) + ' queda envenenado.');
                }
              }
            }
          }
        } else if (u.tipo === 'golemhielo') {
          danar(state, u, t, 6);
          if (t.vivo) {
            t.ralentizado = true;
            state.log.push('🌧 ' + etiqueta(t) + ' queda empapado por la tormenta y se moverá menos.');
          }
        } else if (u.tipo === 'jinete') {
          var junto = DIRS.map(function (dir) { return { x: t.x + dir.x, y: t.y + dir.y }; })
            .filter(function (c) {
              return c.x >= 0 && c.y >= 0 && c.x < BOARD && c.y < BOARD && !enCasilla(state, c.x, c.y);
            }).sort(function (a, b) {
              return (Math.abs(a.x - u.x) + Math.abs(a.y - u.y)) -
                     (Math.abs(b.x - u.x) + Math.abs(b.y - u.y));
            })[0];
          if (!junto) return { ok: false, error: 'No hay casilla libre junto a ese enemigo para cargar.' };
          u.x = junto.x; u.y = junto.y;
          state.log.push('🐕 ' + etiqueta(u) + ' carga contra ' + etiqueta(t) + '.');
          danar(state, u, t, 14);
        }
      }
      u.enfriamiento = hab.enfriamiento;
      cerrarAccion(state, u, facingHab);
      return { ok: true };
    }
    return { ok: false, error: 'Acción desconocida.' };
  }

  // ---- IA: despliega en formación, respeta recuperación y busca flanco/espalda ----
  function equipoIA(dificultad, tamano) {
    tamano = tamano || TAMANO_EQUIPO;
    var equipos = tamano <= 6 ? {
      facil: ['caballero', 'caballero', 'arquero', 'clerigo', 'asesino', 'piromante'],
      normal: ['caballero', 'caballero', 'arquero', 'clerigo', 'asesino', 'mago'],
      dificil: ['caballero', 'caballero', 'arquero', 'clerigo', 'encantadora', 'dragon']
    } : {
      facil: ['caballero', 'caballero', 'arquero', 'clerigo', 'asesino',
        'piromante', 'encantadora', 'golem', 'jinete', 'golemhielo'],
      normal: ['caballero', 'caballero', 'arquero', 'mago', 'clerigo',
        'golem', 'asesino', 'encantadora', 'dragon', 'jinete'],
      dificil: ['caballero', 'caballero', 'arquero', 'arquero', 'clerigo',
        'asesino', 'encantadora', 'piromante', 'dragon', 'bruja']
    };
    return (equipos[dificultad] || equipos.normal).slice();
  }
  function despliegueIA(equipo, team, dificultad) {
    return formacion(dificultad === 'dificil' ? 'ofensiva' :
      (dificultad === 'facil' ? 'equilibrada' : 'defensiva'), equipo, team);
  }
  function mejorFrente(state, u) {
    var enemigos = state.units.filter(function (o) { return o.vivo && o.team !== u.team; });
    if (!enemigos.length) return u.facing;
    enemigos.sort(function (a, b) { return distancia(u, a) - distancia(u, b); });
    return direccionHacia(u, enemigos[0]);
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
      return aplicarAccion(state, team, { type: 'endTurn', facing: mejorFrente(state, elegida) });
    }
    var enemigos = state.units.filter(function (u) { return u.vivo && u.team !== team; });
    var mejor = null;
    mias.forEach(function (u) {
      var clase = CLASSES[u.tipo];
      var posiciones = [{ x: u.x, y: u.y }].concat(casillasMovimiento(state, u));
      posiciones.forEach(function (pos) {
        var ox = u.x, oy = u.y; u.x = pos.x; u.y = pos.y;
        state.units.forEach(function (o) {
          if (!o.vivo || o.id === u.id || distancia(u, o) > clase.alcance) return;
          var score = null;
          if (o.team !== team) {
            var prev = vistaPreviaAtaque(state, u, o);
            var esperado = prev.dano * prev.acierto / 100;
            score = esperado * 2 + (o.hp <= prev.dano ? 60 * prev.acierto / 100 : 0) +
              (prev.posicion === 'espalda' ? 18 : (prev.posicion === 'flanco' ? 8 : 0)) +
              (o.maxHp - o.hp) * 0.4;
          } else if (clase.cura && o.hp < o.maxHp) {
            score = Math.min(clase.cura, o.maxHp - o.hp) * 2 + 12;
          }
          if (score !== null && (!mejor || score > mejor.score)) {
            mejor = { score: score, unitId: u.id, ability: false,
              move: (pos.x === ox && pos.y === oy) ? null : { x: pos.x, y: pos.y },
              targetId: o.id };
          }
        });
        if (u.enfriamiento <= 0 && (dificultad !== 'normal' || Math.random() >= 0.3)) {
          var candidatos = [];
          if (u.tipo === 'golem' || u.tipo === 'asesino') {
            var n = state.units.filter(function (o) {
              return o.vivo && o.team !== team && distancia(u, o) <= 1;
            }).length;
            if (n) candidatos.push({ targetId: null, score: (u.tipo === 'golem' ? 8 : 9) * n * 2 + 16 });
          } else {
            objetivosHabilidad(state, u).forEach(function (o) {
              var danoHab = { caballero: 17, arquero: 12, mago: 11, piromante: 8,
                encantadora: 16, dragon: 14, bruja: 15, golemhielo: 11, jinete: 14 }[u.tipo] || 8;
              var score = u.tipo === 'clerigo'
                ? Math.min(21, o.maxHp - o.hp) * 2 + 16
                : danoHab * 2 + (o.hp <= danoHab ? 80 : 0) + (o.maxHp - o.hp) * 0.4 + 16;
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
        u.x = ox; u.y = oy;
      });
    });
    if (mejor) {
      if (mejor.move) {
        aplicarAccion(state, team, { type: 'move', unitId: mejor.unitId, x: mejor.move.x, y: mejor.move.y });
      }
      var actor = unidad(state, mejor.unitId);
      return aplicarAccion(state, team, {
        type: mejor.ability ? 'ability' : 'attack',
        unitId: mejor.unitId, targetId: mejor.targetId,
        facing: mejorFrente(state, actor)
      });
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
          (d <= CLASSES[u.tipo].alcance && posAtq === 'espalda' ? 12 : 0);
        if (!avance || score > avance.score) {
          avance = { score: score, unitId: u.id, x: pos.x, y: pos.y };
        }
      });
    });
    if (avance) {
      aplicarAccion(state, team, { type: 'move', unitId: avance.unitId, x: avance.x, y: avance.y });
      var actor2 = unidad(state, avance.unitId);
      return aplicarAccion(state, team, { type: 'endTurn', facing: mejorFrente(state, actor2) });
    }
    return aplicarAccion(state, team, { type: 'endTurn' });
  }

  // ---- Retos/puzzles tácticos: ganar en X turnos (escenarios propios) ----
  var PUZZLES = [
    { id: 'espalda', nombre: 'Golpe por la espalda', limite: 2,
      desc: 'Elimina al Guardián de Piedra rojo en 2 rondas. Atácalo por la espalda: más daño y acierto.',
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
    { id: 'paralisis', nombre: 'Paraliza a Quetzalcóatl', limite: 3,
      desc: 'Paraliza a Quetzalcóatl con el canto de Xochipilli y elimínala en 3 rondas.',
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
        enfriamiento: 0, veneno: 0, ralentizado: false, recuperacion: 0, paralizado: 0
      };
    });
    var state = {
      board: BOARD, units: units, turn: 0, primerJugador: 0, turnNumber: 1,
      tamano: units.filter(function (u) { return u.team === 0; }).length,
      limiteTurnos: puzzle.limite, puzzle: puzzle.id, objetivo: puzzle.objetivo,
      movedUnitId: null, undo: null, winner: null, repeticiones: {},
      rng: (semilla || 1234567) >>> 0,
      log: ['🧩 Reto: ' + puzzle.nombre + '. ' + puzzle.desc]
    };
    registrarRepeticion(state);
    return state;
  }

  var api = {
    BOARD: BOARD, CLASSES: CLASSES, ORDEN: ORDEN, ESPECIALES: ESPECIALES, TODAS: TODAS,
    TAMANO_EQUIPO: TAMANO_EQUIPO, EQUIPO_CLASICO: EQUIPO_CLASICO, DIRS: DIRS,
    LIMITES: LIMITES, limiteClase: limiteClase, conteoEquipo: conteoEquipo,
    errorEquipo: errorEquipo, ajustarEquipo: ajustarEquipo,
    ajustarFormacion: ajustarFormacion,
    NOMBRES_DIR: NOMBRES_DIR, equipoValido: equipoValido, enZona: enZona,
    despliegueValido: despliegueValido, formacion: formacion,
    despliegueAleatorio: despliegueAleatorio, crearPartida: crearPartida,
    unidad: unidad, enCasilla: enCasilla, distancia: distancia,
    listaParaActuar: listaParaActuar, posicionAtaque: posicionAtaque,
    vistaPreviaAtaque: vistaPreviaAtaque, casillasMovimiento: casillasMovimiento,
    objetivos: objetivos, objetivosHabilidad: objetivosHabilidad,
    habilidadLista: habilidadLista, aplicarAccion: aplicarAccion,
    equipoIA: equipoIA, despliegueIA: despliegueIA, turnoIA: turnoIA, etiqueta: etiqueta,
    PUZZLES: PUZZLES, crearEscenario: crearEscenario
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.TacticsGame = api;
})(typeof window !== 'undefined' ? window : globalThis);
