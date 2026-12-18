// Colección de la arena: la cuenta registrada acumula puntos,
// monedas y diamantes jugando y compra unidades/Gold en la tienda
// con cualquiera de esas tres monedas del juego; las élite
// (dragones y especiales) son para miembros Gold. Sin cobro real.
// Lógica pura (app + pruebas). La app la guarda en localStorage del teléfono.
(function (global) {
  'use strict';

  var RETOS = {
    dragon:     { requisito: 'Gana 3 partidas', meta: 3, campo: 'victorias' },
    bruja:      { requisito: 'Gana 1 partida contra la IA en dificultad difícil', meta: 1, campo: 'victoriasDificil' },
    golemhielo: { requisito: 'Gana 1 partida contra la IA sin perder ninguna unidad', meta: 1, campo: 'sinPerder' },
    jinete:     { requisito: 'Logra una racha de 3 victorias seguidas (contra IA o en línea)', meta: 3, campo: 'mejorRacha' }
  };
  var ESPECIALES = Object.keys(RETOS);

  // Catálogo de campeones. Los de la hueste inicial son libres;
  // avanzadas con puntos; élite solo para miembros Gold (+ puntos).
  var CATALOGO = {
    torrebarrera: { nivel: 'avanzada', precio: 300, monedas: 300, gemas: 3 },
    espiritu:     { nivel: 'avanzada', precio: 300, monedas: 300, gemas: 3 },
    golemlodo:    { nivel: 'avanzada', precio: 350, monedas: 350, gemas: 4 },
    furgon:       { nivel: 'avanzada', precio: 400, monedas: 400, gemas: 4 },
    torrerayo:    { nivel: 'avanzada', precio: 450, monedas: 450, gemas: 5 },
    golememboscada:{ nivel: 'avanzada', precio: 500, monedas: 500, gemas: 5 },
    jinete:       { nivel: 'elite', precio: 700, monedas: 700, gemas: 7 },
    bruja:        { nivel: 'elite', precio: 800, monedas: 800, gemas: 8 },
    golemhielo:   { nivel: 'elite', precio: 900, monedas: 900, gemas: 9 },
    dragontirano: { nivel: 'elite', precio: 1000, monedas: 1000, gemas: 10 },
    dragon:       { nivel: 'elite', precio: 1200, monedas: 1200, gemas: 12 }
  };
  var PRECIO_GOLD = 1500; // puntos, sin dinero real
  var PRECIO_GOLD_MONEDAS = 1500;
  var PRECIO_GOLD_GEMAS = 15;
  var MONEDAS_TIENDA = {
    puntos: { campo: 'puntos', icono: '🏅', nombre: 'puntos' },
    monedas: { campo: 'monedas', icono: '🪙', nombre: 'monedas' },
    gemas: { campo: 'gemas', icono: '💎', nombre: 'diamantes' }
  };
  function asegurarSaldosTienda(col) {
    asegurarPuntos(col);
    if (col.monedas === undefined) col.monedas = 100;
    if (col.gemas === undefined) col.gemas = 5;
    return col;
  }
  function precioEn(item, moneda) {
    if (!item) return 0;
    if (moneda === 'monedas') return item.monedas;
    if (moneda === 'gemas') return item.gemas;
    return item.precio;
  }
  function precioGoldEn(moneda) {
    if (moneda === 'monedas') return PRECIO_GOLD_MONEDAS;
    if (moneda === 'gemas') return PRECIO_GOLD_GEMAS;
    return PRECIO_GOLD;
  }
  // Temporadas como el original: cada mes calendario es una
  // temporada; al cambiar, puntos, Gold y desbloqueos se reinician
  // (queda el historial). Válido en todos los modos de juego.
  var MESES = ['enero','febrero','marzo','abril','mayo','junio','julio',
    'agosto','septiembre','octubre','noviembre','diciembre'];
  function temporadaDe(fecha) {
    var d = fecha || new Date();
    return { clave: d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0'),
      nombre: 'Temporada ' + MESES[d.getMonth()] + ' ' + d.getFullYear(),
      fin: new Date(d.getFullYear(), d.getMonth()+1, 1) };
  }
  function asegurarTemporada(col, fecha) {
    var t = temporadaDe(fecha);
    if (!col.temporada) { col.temporada = t.clave; return false; }
    if (col.temporada === t.clave) return false;
    col.historialTemporadas = col.historialTemporadas || [];
    col.historialTemporadas.push({ temporada: col.temporada,
      puntos: col.puntos || 0, gold: !!col.gold,
      desbloqueadas: (col.desbloqueadas || []).slice(),
      victoriasTemporada: col.victoriasTemporada || 0 });
    col.reinicioTemporada = { de: col.temporada, a: t.clave,
      nombre: t.nombre };
    col.temporada = t.clave;
    col.puntos = 0; col.gold = false; col.desbloqueadas = [];
    col.victoriasTemporada = 0; col.ultimosPuntos = 0;
    return true;
  }
  function asegurarPuntos(col) {
    if (!col.desbloqueadas) col.desbloqueadas = [];
    if (!col.desactivadas) col.desactivadas = [];
    if (col.puntos === undefined) {
      // Retroactivo: las victorias ya ganadas cuentan como puntos.
      col.puntos = (col.victorias || 0) * 100 +
        (col.victoriasDificil || 0) * 50 + (col.sinPerder || 0) * 50;
    }
    if (col.gold === undefined) col.gold = false;
    asegurarTemporada(col);
    return col;
  }
  function esDesbloqueable(tipo) { return !!CATALOGO[tipo]; }
  function puedeUsar(col, tipo) {
    asegurarPuntos(col);
    if (col.desactivadas.indexOf(tipo) >= 0) return false;
    if (!CATALOGO[tipo]) return true; // básica libre
    return col.desbloqueadas.indexOf(tipo) >= 0;
  }
  // Super usuario: activar o quitar cualquier pieza a una cuenta,
  // también las básicas (quedan en desactivadas) y las élite sin Gold.
  function activarPiezaSuper(col, tipo, activa) {
    asegurarPuntos(col);
    col.desactivadas = col.desactivadas.filter(function (t) { return t !== tipo; });
    if (activa) {
      if (CATALOGO[tipo] && col.desbloqueadas.indexOf(tipo) < 0) {
        col.desbloqueadas.push(tipo);
      }
    } else {
      col.desbloqueadas = col.desbloqueadas.filter(function (t) { return t !== tipo; });
      col.desactivadas.push(tipo);
    }
    return { ok: true, activa: puedeUsar(col, tipo) };
  }
  // Super usuario: dar o quitar oro (monedas) y diamantes (gemas).
  function ajustarSaldoSuper(col, campo, cantidad) {
    if (campo !== 'monedas' && campo !== 'gemas') return { error: 'Saldo no válido.' };
    if (col[campo] === undefined) col[campo] = campo === 'monedas' ? 100 : 5;
    col[campo] = Math.max(0, col[campo] + (Math.round(+cantidad) || 0));
    return { ok: true, saldo: col[campo] };
  }
  function puntosPorPartida(col, datos) {
    if (datos.registrada === false) return 0; // invitado no acumula
    var pts = datos.gano ? 100 : (datos.empate ? 25 : 10);
    if (datos.gano && datos.dificultad === 'dificil') pts += 50;
    if (datos.gano && datos.sinPerder) pts += 50;
    if (datos.gano && datos.modo === 'online') pts += 50;
    if (col.gold) pts = Math.round(pts * 1.5); // Gold: +50%
    return pts;
  }
  function comprarPieza(col, tipo, registrada, moneda, esSuper) {
    asegurarSaldosTienda(col);
    var item = CATALOGO[tipo];
    if (!item) return { error: 'Esa pieza ya es básica y libre.' };
    if (col.desbloqueadas.indexOf(tipo) >= 0) return { ok: true, yaEraTuya: true };
    moneda = MONEDAS_TIENDA[moneda] ? moneda : 'puntos';
    if (esSuper) {
      col.desactivadas = col.desactivadas.filter(function (t) { return t !== tipo; });
      col.desbloqueadas.push(tipo);
      return { ok: true, precio: 0, moneda: moneda, super: true };
    }
    if (registrada === false) return { error: 'Crea tu cuenta o inicia sesión: solo la cuenta registrada compra y desbloquea piezas en la tienda.' };
    if (item.nivel === 'elite' && !col.gold) {
      return { error: 'Pieza élite: primero activa tu membresía Gold en la tienda.' };
    }
    var precio = precioEn(item, moneda), datos = MONEDAS_TIENDA[moneda];
    if (col[datos.campo] < precio) {
      return { error: 'Te faltan ' + (precio - col[datos.campo]) + ' ' +
        datos.nombre + ' ' + datos.icono + ' para comprar esta pieza.' };
    }
    col[datos.campo] -= precio;
    col.desactivadas = col.desactivadas.filter(function (t) { return t !== tipo; });
    col.desbloqueadas.push(tipo);
    return { ok: true, precio: precio, moneda: moneda, saldo: col[datos.campo] };
  }
  function activarGold(col, registrada, moneda, esSuper) {
    asegurarSaldosTienda(col);
    if (col.gold) return { ok: true, yaEraGold: true };
    moneda = MONEDAS_TIENDA[moneda] ? moneda : 'puntos';
    if (esSuper) { col.gold = true; return { ok: true, precio: 0, moneda: moneda, super: true }; }
    if (registrada === false) return { error: 'Crea tu cuenta o inicia sesión para ser miembro Gold.' };
    var precio = precioGoldEn(moneda), datos = MONEDAS_TIENDA[moneda];
    if (col[datos.campo] < precio) {
      return { error: 'Te faltan ' + (precio - col[datos.campo]) + ' ' +
        datos.nombre + ' ' + datos.icono + ' para Gold. Sin cobro real.' };
    }
    col[datos.campo] -= precio;
    col.gold = true;
    return { ok: true, precio: precio, moneda: moneda, saldo: col[datos.campo] };
  }


  function crearColeccion() {
    return {
      desbloqueadas: [], puntos: 0, gold: false, temporada: '', victoriasTemporada: 0, historialTemporadas: [], monedas: 100, gemas: 5, cosmeticos: [], marco: '', ultimaRecompensa: '', partidas: 0, victorias: 0, derrotas: 0, victoriasIA: 0,
      victoriasDificil: 0, sinPerder: 0, racha: 0, mejorRacha: 0, eventos: {}, porModo: {}, torneos: 0
    };
  }

  // Evento semanal simulado local: cada semana rota la pieza premio.
  // Reto: ganar 2 partidas contra la IA esa semana.
  function claveSemana(fecha) {
    var d = new Date(Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()));
    var dia = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dia);
    var inicioAno = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    var semana = Math.ceil((((d - inicioAno) / 86400000) + 1) / 7);
    return { clave: d.getUTCFullYear() + '-S' + semana, semana: semana };
  }
  function eventoDeSemana(fecha) {
    var s = claveSemana(fecha || new Date());
    var premio = ESPECIALES[s.semana % ESPECIALES.length];
    return {
      clave: s.clave, premio: premio, meta: 2,
      descripcion: 'Evento de la semana: gana 2 partidas contra la IA y desbloquea una pieza especial.'
    };
  }

  function progreso(col, tipo) {
    var reto = RETOS[tipo];
    if (!reto) return null;
    return {
      actual: Math.min(col[reto.campo] || 0, reto.meta),
      meta: reto.meta, requisito: reto.requisito,
      desbloqueada: col.desbloqueadas.indexOf(tipo) >= 0
    };
  }

  // Registra el fin de una partida y devuelve las piezas recién desbloqueadas.
  // datos: {gano:bool, modo:'ia'|'local'|'online', dificultad:'facil'|'normal'|'dificil',
  //         sinPerder:bool, fecha:Date}
  function registrarPartida(col, datos) {
    asegurarPuntos(col); asegurarTemporada(col, datos.fecha);
    col.partidas = (col.partidas || 0) + 1;
    if (datos.gano && datos.registrada !== false) col.victoriasTemporada = (col.victoriasTemporada||0)+1;
    col.ultimosPuntos = puntosPorPartida(col, datos);
    col.puntos += col.ultimosPuntos;
    if (col.monedas === undefined) col.monedas = 100;
    if (col.gemas === undefined) col.gemas = 5;
    col.monedas += datos.gano ? 50 : (datos.empate ? 20 : 10);
    if (datos.gano && datos.dificultad === 'dificil') col.gemas += 1;
    col.porModo = col.porModo || {};
    var pm = col.porModo[datos.modo] || { partidas: 0, victorias: 0 };
    pm.partidas++; if (datos.gano) pm.victorias++;
    col.porModo[datos.modo] = pm;
    if (!datos.gano && !datos.empate) col.derrotas = (col.derrotas || 0) + 1;
    var nuevas = [];
    function desbloquear(tipo) {
      if (col.desbloqueadas.indexOf(tipo) < 0) {
        col.desbloqueadas.push(tipo);
        nuevas.push(tipo);
      }
    }
    if (datos.gano) {
      col.victorias++;
      if (datos.modo === 'ia') {
        col.victoriasIA++;
        if (datos.dificultad === 'dificil') col.victoriasDificil++;
        if (datos.sinPerder) col.sinPerder++;
        var ev = eventoDeSemana(datos.fecha || new Date());
        var registro = col.eventos[ev.clave] || { victoriasIA: 0, completado: false };
        registro.victoriasIA++;
        if (registro.victoriasIA >= ev.meta && !registro.completado) {
          registro.completado = true;
          desbloquear(ev.premio);
        }
        col.eventos[ev.clave] = registro;
      }
      if (['ia','online','rapida','torneo'].indexOf(datos.modo) >= 0) {
        col.racha++;
        if (col.racha > col.mejorRacha) col.mejorRacha = col.racha;
      }
    } else if (!datos.empate && ['ia','online','rapida','torneo'].indexOf(datos.modo) >= 0) {
      col.racha = 0;
    }
    if (datos.registrada !== false) ESPECIALES.forEach(function (tipo) {
      var p = progreso(col, tipo);
      if (p.actual >= p.meta) desbloquear(tipo);
    });
    return nuevas;
  }

  // Ranking local y logros derivados de las estadísticas guardadas.
  function ranking(col) {
    var puntos = (col.victorias || 0) * 100 + (col.victoriasDificil || 0) * 150 +
      (col.sinPerder || 0) * 120 + (col.mejorRacha || 0) * 40 +
      (col.desbloqueadas || []).length * 250;
    var nivel = puntos >= 2500 ? 'Leyenda de la arena' : puntos >= 1500 ? 'Campeón' :
      puntos >= 800 ? 'Veterano' : puntos >= 300 ? 'Gladiador' : 'Novato';
    return { puntos: puntos, nivel: nivel };
  }
  function logros(col) {
    return [
      { nombre: 'Primera victoria', hecho: (col.victorias || 0) >= 1, detalle: 'Gana tu primera partida' },
      { nombre: 'Cazador de IA', hecho: (col.victoriasIA || 0) >= 5, detalle: 'Gana 5 partidas contra la IA' },
      { nombre: 'Sin bajas', hecho: (col.sinPerder || 0) >= 1, detalle: 'Gana contra la IA sin perder unidades' },
      { nombre: 'Modo difícil', hecho: (col.victoriasDificil || 0) >= 1, detalle: 'Gana contra la IA en difícil' },
      { nombre: 'Racha de fuego', hecho: (col.mejorRacha || 0) >= 3, detalle: 'Racha de 3 victorias' },
      { nombre: 'Coleccionista', hecho: (col.desbloqueadas || []).length >= 4, detalle: 'Desbloquea las 4 piezas especiales' },
      { nombre: 'Veterano', hecho: (col.partidas || 0) >= 20, detalle: 'Juega 20 partidas' }
    ];
  }

  // Torneo contra la IA por rondas: ganarlo desbloquea una especial al azar
  // entre las bloqueadas (o suma puntos si ya están todas).
  function registrarTorneo(col, registrada) {
    asegurarPuntos(col);
    if (registrada !== false) col.puntos += col.gold ? 450 : 300;
    col.torneos = (col.torneos || 0) + 1;
    if (col.monedas === undefined) col.monedas = 100;
    if (col.gemas === undefined) col.gemas = 5;
    col.monedas += 150; col.gemas += 3;
    if (registrada === false) return null;
    var bloqueadas = ESPECIALES.filter(function (t) {
      return col.desbloqueadas.indexOf(t) < 0;
    });
    if (!bloqueadas.length) return null;
    var premio = bloqueadas[Math.floor(Math.random() * bloqueadas.length)];
    col.desbloqueadas.push(premio);
    return premio;
  }

  // 8.20 (Luis): sincronizar cuentas con el servidor. Cuando el
  // servidor trae una revision mas nueva (p. ej. Luis dio diamantes o
  // activo una pieza desde su panel), su coleccion manda en saldos,
  // puntos, Gold y piezas desactivadas; las desbloqueadas se unen y
  // las estadisticas se quedan con el mayor, para no perder lo jugado
  // sin conexion ni deshacer lo que el super quito.
  function fusionarColecciones(servidor, cliente) {
    var base = crearColeccion();
    [servidor, cliente].forEach(function (c) {
      if (!c) return;
      Object.keys(c).forEach(function (k) {
        if (base[k] === undefined) base[k] = c[k];
      });
    });
    var srv = servidor || {}, cli = cliente || {};
    ['monedas','gemas','puntos','gold','temporada','marco',
     'ultimaRecompensa','racha','ultimosPuntos','reinicioTemporada']
      .forEach(function (k) {
        base[k] = srv[k] !== undefined ? srv[k] : cli[k];
      });
    if (base.gold === undefined) base.gold = false;
    base.desactivadas = (srv.desactivadas || []).slice();
    var des = {};
    (srv.desbloqueadas || []).concat(cli.desbloqueadas || [])
      .forEach(function (t) {
        if (base.desactivadas.indexOf(t) < 0) des[t] = true;
      });
    base.desbloqueadas = Object.keys(des);
    ['partidas','victorias','derrotas','victoriasIA','victoriasDificil',
     'sinPerder','mejorRacha','torneos','victoriasTemporada']
      .forEach(function (k) {
        base[k] = Math.max(+srv[k] || 0, +cli[k] || 0);
      });
    base.cosmeticos = Array.from(new Set(
      (srv.cosmeticos || []).concat(cli.cosmeticos || [])));
    function unirObjetos(a, b) {
      var out = {};
      [a || {}, b || {}].forEach(function (o) {
        Object.keys(o).forEach(function (k) {
          var v = o[k];
          if (v && typeof v === 'object' && !Array.isArray(v)) {
            out[k] = out[k] || {};
            Object.keys(v).forEach(function (kk) {
              out[k][kk] = typeof v[kk] === 'number'
                ? Math.max(+out[k][kk] || 0, v[kk]) : v[kk];
            });
          } else if (out[k] === undefined) out[k] = v;
        });
      });
      return out;
    }
    base.eventos = unirObjetos(srv.eventos, cli.eventos);
    base.porModo = unirObjetos(srv.porModo, cli.porModo);
    var hist = {};
    (srv.historialTemporadas || []).concat(cli.historialTemporadas || [])
      .forEach(function (h) { if (h && h.temporada) hist[h.temporada] = h; });
    base.historialTemporadas = Object.keys(hist).map(function (k) { return hist[k]; });
    asegurarPuntos(base);
    return base;
  }

  var api = {
    RETOS: RETOS, ESPECIALES: ESPECIALES, crearColeccion: crearColeccion,
    eventoDeSemana: eventoDeSemana, progreso: progreso, registrarPartida: registrarPartida,
    ranking: ranking, logros: logros, registrarTorneo: registrarTorneo,
    CATALOGO: CATALOGO, PRECIO_GOLD: PRECIO_GOLD,
    PRECIO_GOLD_MONEDAS: PRECIO_GOLD_MONEDAS,
    PRECIO_GOLD_GEMAS: PRECIO_GOLD_GEMAS,
    MONEDAS_TIENDA: MONEDAS_TIENDA, asegurarSaldosTienda: asegurarSaldosTienda,
    precioEn: precioEn, precioGoldEn: precioGoldEn,
    asegurarPuntos: asegurarPuntos, esDesbloqueable: esDesbloqueable,
    puedeUsar: puedeUsar, puntosPorPartida: puntosPorPartida,
    comprarPieza: comprarPieza, activarGold: activarGold,
    temporadaDe: temporadaDe, asegurarTemporada: asegurarTemporada,
    activarPiezaSuper: activarPiezaSuper, ajustarSaldoSuper: ajustarSaldoSuper,
    fusionarColecciones: fusionarColecciones
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.TacticsColeccion = api;
})(typeof window !== 'undefined' ? window : globalThis);
