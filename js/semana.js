// "Organiza tu semana": ver lunes a domingo y acomodar las rutinas como te convenga.
// Tocas una rutina y después el día donde la quieres: se intercambian. Cada cambio se guarda como
// el plan de esa fecha (log[fecha].plan). Solo quedan fijos los días con series hechas, para no perder lo anotado.
// Los días que no entrenaste (pasados, hoy o los que vienen) se pueden mover, aunque hayas tocado "No fui" o "Terminé el día".
import { PLAN, GRUPOS } from './data.js';
import { S, dia, leerDia, guardar } from './store.js';
import { info, sumar, lunesDe, diaDe, fechaCorta, NOMBRE_DIA } from './calendario.js';
import { planDe, resumenDia, ejercicio, nombreVariante } from './rutina.js';
import { $, ico, abrirHoja, cerrarHoja, vibrar, aviso } from './util.js';

const CORTO = { lun: 'Lun', mar: 'Mar', mie: 'Mié', jue: 'Jue', vie: 'Vie', sab: 'Sáb', dom: 'Dom' };
const esGym = p => p.diaPlan !== 'sab' && p.diaPlan !== 'dom' && !!PLAN[p.variante]?.[p.diaPlan];
const nombre = p => (p.diaPlan === 'sab' ? 'Trote y afloje' : p.diaPlan === 'dom' ? 'Descanso' : PLAN[p.variante][p.diaPlan].t);
const sub = p => (p.diaPlan === 'sab' ? 'Cardio suave y movilidad' : p.diaPlan === 'dom' ? 'Recuperar' : `${PLAN[p.variante][p.diaPlan].sub} · Rutina ${nombreVariante(p.variante)}`);
const color = p => (p.diaPlan === 'sab' ? GRUPOS.cardio.c : p.diaPlan === 'dom' ? 'var(--txt2)' : GRUPOS[ejercicio(PLAN[p.variante][p.diaPlan].e[0][0]).g].c);

// Guarda la rutina p en la fecha x (si es la que ya tocaba por calendario, quita el cambio)
function poner(x, p) {
  const auto = info(x, S().ajustes.inicio);
  const igual = p.diaPlan === auto.dia && (p.variante === auto.variante || p.diaPlan === 'sab' || p.diaPlan === 'dom');
  if (igual) delete dia(x).plan; else dia(x).plan = { variante: p.variante, dia: p.diaPlan };
}
const hecho = x => resumenDia(x).algo;
// Marcado como entrenado sin ninguna serie anotada ("Ya entrené hoy" / "Sí fui"): se puede desmarcar
const soloMarca = x => resumenDia(x).series === 0 && !!leerDia(x).hecho && !leerDia(x).sab;

// Qué se puede mover: todo día sin entrenar. De los pasados, los de gimnasio que no hiciste (los rescatas pasándolos a otro día).
function estado(x, hoyF) {
  const p = planDe(x);
  if (hecho(x)) return { p, tipo: 'hecho', mover: false };
  if (x < hoyF) return esGym(p) ? { p, tipo: 'falta', mover: true } : { p, tipo: 'pasado', mover: false };
  return { p, tipo: x === hoyF ? 'hoy' : 'futuro', mover: true };
}

function intercambiar(a, b, hoyF) {
  const pa = planDe(a), pb = planDe(b);
  poner(a, pb); poner(b, pa);
  // Un día que ya pasó y se "rescata" queda marcado para que no vuelva a salir el aviso
  for (const [x, y] of [[a, b], [b, a]]) if (x < hoyF) { dia(x).movido = y; delete dia(x).ignorar; }
  // Lo de un día que no hiciste no se arrastra: "Terminé el día" vacío y lo marcado como no hecho se limpian
  for (const x of [a, b]) { const d = leerDia(x); if (d.fin && !hecho(x)) { delete dia(x).fin; delete dia(x).reg; } }
}

// Hoy no vas: todo corre un día (hoy toma lo del domingo, que suele ser el descanso)
function correrUnDia(hoyF) {
  const dias = [];
  for (let x = hoyF; x <= sumar(lunesDe(hoyF), 6); x = sumar(x, 1)) dias.push(x);
  const ps = dias.map(planDe);
  dias.forEach((x, i) => poner(x, ps[(i - 1 + ps.length) % ps.length]));
}

export function hojaSemana(hoyF, { seleccion = null, alCambiar } = {}) {
  let lunes = lunesDe(seleccion && seleccion < hoyF ? seleccion : hoyF), sel = seleccion;
  const h = abrirHoja('<div id="sem"></div>');
  const caja = $('#sem', h);
  const pintar = () => {
    const dias = Array.from({ length: 7 }, (_, i) => sumar(lunesDe(lunes), i));
    const ests = dias.map(x => estado(x, hoyF));
    const hayCambios = dias.some(x => leerDia(x).plan && !hecho(x));
    const enEsta = lunes === lunesDe(hoyF), eh = estado(hoyF, hoyF);
    const puedeCorrer = enEsta && eh.mover && eh.p.diaPlan !== 'dom';
    caja.innerHTML = `
      <h3 class="hoja-t">Organiza tu semana</h3>
      <p class="hoja-sub">${sel ? `Ahora toca el día donde quieres <b>${nombre(planDe(sel))}</b> (${CORTO[diaDe(sel)]} ${fechaCorta(sel).split(' ')[0]}). Se intercambian: ese día pasa al ${NOMBRE_DIA[diaDe(sel)].toLowerCase()}.` : 'Toca una rutina y después el día donde la quieres: se intercambian. También puedes rescatar un día que faltaste.'}</p>
      ${sel ? `<button class="link sem-cancelar" data-acc="cancelar">${ico('deshacer')} Cancelar</button>` : ''}
      <div class="seg seg-3" role="radiogroup" aria-label="Semana">
        ${[[-7, 'Pasada'], [0, 'Esta semana'], [7, 'Próxima']].map(([k, n]) => `<button data-sem="${k}" role="radio" aria-checked="${lunes === sumar(lunesDe(hoyF), k)}">${n}</button>`).join('')}
      </div>
      ${puedeCorrer && !sel ? `<div class="sem-hoyno"><b>¿Hoy no puedes entrenar?</b><small>Si te sentiste mal o no te dio tiempo, elige cómo lo acomodas:</small>
        <button class="btn-sec" data-acc="pasar-hoy">${ico('cambiar')} Pasar lo de hoy a otro día</button>
        <p class="txt2 peq">Eliges el día (el sábado, el domingo o el que quieras) y se intercambian: hoy te queda lo de ese día.</p>
        <button class="btn-sec" data-acc="correr">${ico('cal')} Correr la semana un día</button>
        <p class="txt2 peq">Lo de hoy pasa a mañana, lo de mañana al día siguiente, y así hasta el domingo. Hoy queda de descanso.</p></div>` : ''}
      <div class="sem-lista">${dias.map((x, i) => {
        const e = ests[i], movida = !!leerDia(x).plan;
        const etiqueta = { hecho: `${ico('check')} Hecho`, falta: leerDia(x).movido ? 'Movido' : leerDia(x).ignorar ? 'No fuiste' : 'Faltaste', hoy: 'Hoy', pasado: '', futuro: '' }[e.tipo];
        return `<button class="sem-dia ${e.tipo} ${x === sel ? 'sel' : ''} ${e.mover ? '' : 'fijo'}" data-x="${x}" style="--c:${color(e.p)}" aria-pressed="${x === sel}" aria-label="${NOMBRE_DIA[diaDe(x)]} ${fechaCorta(x)}: ${nombre(e.p)}${etiqueta ? ', ' + e.tipo : ''}">
          <span class="sem-fecha"><b>${CORTO[diaDe(x)]}</b><small>${fechaCorta(x).split(' ')[0]}</small></span>
          <span class="sem-rut"><b>${nombre(e.p)}</b><small>${sub(e.p)}${movida && e.tipo !== 'hecho' ? ` · <em>cambiado</em>` : ''}</small></span>
          ${etiqueta ? `<span class="sem-est">${etiqueta}</span>` : ''}
        </button>`;
      }).join('')}</div>
      ${hayCambios ? `<button class="btn-sec" data-acc="deshacer">${ico('deshacer')} Volver al plan original de esta semana</button>` : ''}
      <button class="btn-pri" data-acc="listo">Listo</button>`;
  };
  pintar();
  const cambio = msg => { guardar(); vibrar(12); if (msg) aviso(msg, 'check'); pintar(); alCambiar?.(); };
  h.onclick = ev => {
    const s = ev.target.closest('[data-sem]');
    if (s) { lunes = sumar(lunesDe(hoyF), Number(s.dataset.sem)); return pintar(); }
    const a = ev.target.closest('[data-acc]')?.dataset.acc;
    if (a === 'listo') return cerrarHoja();
    if (a === 'cancelar') { sel = null; return pintar(); }
    if (a === 'pasar-hoy') { sel = hoyF; vibrar(8); pintar(); caja.querySelector('.sem-lista')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return; }
    if (a === 'correr') {
      correrUnDia(hoyF); sel = null;
      return cambio(`Hoy descansas. Mañana: ${nombre(planDe(sumar(hoyF, 1)))}`);
    }
    if (a === 'deshacer') {
      for (let i = 0; i < 7; i++) {
        const x = sumar(lunes, i);
        if (hecho(x)) continue;
        delete dia(x).plan; delete dia(x).movido;
        // Si traía un día rescatado de otra semana, ese día vuelve a quedar como estaba
        for (let k = 1; k <= 14; k++) { const y = sumar(x, -k); if (leerDia(y).movido === x) { delete dia(y).movido; delete dia(y).plan; } }
      }
      sel = null;
      return cambio('Semana como estaba en el plan');
    }
    const b = ev.target.closest('[data-x]');
    if (!b) return;
    const x = b.dataset.x, e = estado(x, hoyF);
    if (!e.mover) {
      // Marcado como entrenado sin series: si no fuiste, se desmarca y ya se puede mover
      if (e.tipo === 'hecho' && soloMarca(x)) {
        if (confirm(`El ${NOMBRE_DIA[diaDe(x)].toLowerCase()} está marcado como entrenado, pero sin nada anotado. ¿Lo desmarco para poder moverlo?`)) {
          delete dia(x).hecho; guardar(); vibrar(8); pintar(); alCambiar?.();
          aviso('Desmarcado: ahora lo puedes mover', 'check');
        }
        return;
      }
      aviso(e.tipo === 'hecho' ? 'Ese día tiene series anotadas: queda como está para no perderlas' : 'Ese día era de descanso y ya pasó', 'cal');
      return;
    }
    if (!sel) { sel = x; vibrar(8); return pintar(); }
    if (sel === x) { sel = null; return pintar(); }
    if (sel < hoyF && x < hoyF) { aviso('Los dos días ya pasaron: elige hoy o un día que venga', 'cal'); return; }
    const de = sel; sel = null;
    intercambiar(de, x, hoyF);
    cambio(`${CORTO[diaDe(x)]}: ${nombre(planDe(x))} · ${CORTO[diaDe(de)]}: ${nombre(planDe(de))}`);
  };
}
