// Colección de piezas especiales: se ganan en eventos/retos, como antes.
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

  function crearColeccion() {
    return {
      desbloqueadas: [], monedas: 100, gemas: 5, cosmeticos: [], marco: '', ultimaRecompensa: '', partidas: 0, victorias: 0, derrotas: 0, victoriasIA: 0,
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
    col.partidas = (col.partidas || 0) + 1;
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
    ESPECIALES.forEach(function (tipo) {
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
  function registrarTorneo(col) {
    col.torneos = (col.torneos || 0) + 1;
    if (col.monedas === undefined) col.monedas = 100;
    if (col.gemas === undefined) col.gemas = 5;
    col.monedas += 150; col.gemas += 3;
    var bloqueadas = ESPECIALES.filter(function (t) {
      return col.desbloqueadas.indexOf(t) < 0;
    });
    if (!bloqueadas.length) return null;
    var premio = bloqueadas[Math.floor(Math.random() * bloqueadas.length)];
    col.desbloqueadas.push(premio);
    return premio;
  }

  var api = {
    RETOS: RETOS, ESPECIALES: ESPECIALES, crearColeccion: crearColeccion,
    eventoDeSemana: eventoDeSemana, progreso: progreso, registrarPartida: registrarPartida,
    ranking: ranking, logros: logros, registrarTorneo: registrarTorneo
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.TacticsColeccion = api;
})(typeof window !== 'undefined' ? window : globalThis);
