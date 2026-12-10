// Pantalla del equipo (TV): mascota, corazones, mural y Realtime.
const params = new URLSearchParams(location.search);
const equipoId = Number(params.get('e')) || 1;
const $ = s => document.querySelector(s);

// ponytail: offset fijo -03:00 (horario de verano de Chile); usar la vista si importa en invierno.
const inicioMes = hoyChile().slice(0, 8) + '01T00:00:00-03:00';

let demo = false;
let resumen = [];   // filas de resumen_equipos
let registros = []; // registros del mes del equipo
let meta = 100;

// Datos falsos mientras la base no existe.
function datosDemo() {
  demo = true;
  resumen = [
    { equipo_id: 1, nombre: 'Equipo Norte', salud: 75 },
    { equipo_id: 2, nombre: 'Equipo Sur', salud: 35 },
    { equipo_id: 3, nombre: 'Equipo Centro', salud: 15 },
  ];
  const n = { 1: 75, 2: 40, 3: 20 }[equipoId] || 30;
  registros = Array.from({ length: n }, (_, i) => ({ id: i, dias: i % 3 === 0 ? 0 : 2 }));
  meta = 100;
}

async function cargar() {
  const [r1, r2, r3] = await Promise.all([
    sb.from('resumen_equipos').select('*').order('equipo_id'),
    sb.from('registros').select('id, dias, puntos, creado_en')
      .eq('equipo_id', equipoId).gte('creado_en', inicioMes).order('creado_en'),
    sb.from('equipos').select('meta_mes').eq('id', equipoId).single(),
  ]);
  if (r1.error || r2.error || r3.error) return datosDemo();
  demo = false;
  resumen = r1.data;
  registros = r2.data;
  meta = r3.data.meta_mes;
}

function pintar(nuevoId) {
  const yo = resumen.find(r => r.equipo_id === equipoId) || { nombre: 'Equipo ' + equipoId };
  const puntos = registros.reduce((s, r) => s + (r.puntos ?? puntosPorDias(r.dias)), 0);
  const salud = demo ? yo.salud : saludDe(puntos, meta);
  const mismoDia = registros.filter(r => r.dias === 0).length;

  document.title = yo.nombre + ' · Brote';
  $('#nombre').textContent = yo.nombre;
  $('#demo').hidden = !demo;
  $('#mascota').textContent = mascotaDe(salud);
  $('#salud').value = salud;
  $('#salud-num').textContent = salud + '%';
  $('#n-registros').textContent = registros.length;
  $('#n-mismo-dia').textContent = mismoDia;
  $('#n-meta').textContent = meta;

  // Corazones: 5 × salud/100, con medios.
  const vidas = Math.round(salud / 10) / 2;
  $('#corazones').innerHTML = Array.from({ length: 5 }, (_, i) => {
    const c = vidas >= i + 1 ? '' : vidas >= i + 0.5 ? ' is-half' : ' is-empty';
    return `<i class="nes-icon is-medium heart${c}"></i>`;
  }).join('');

  // Mural: una celda por registro, dorada si fue el mismo día.
  $('#mural').innerHTML = Array.from({ length: meta }, (_, i) => {
    const r = registros[i];
    if (!r) return '<i></i>';
    const cls = (r.dias === 0 ? 'oro' : 'hecho') + (r.id === nuevoId ? ' nuevo' : '');
    return `<i class="${cls}" title="Registro ${i + 1}"></i>`;
  }).join('');

  // Liga de equipos (desde la vista resumen_equipos).
  $('#liga').innerHTML = resumen.map(r => `
    <a href="?e=${r.equipo_id}" class="${r.equipo_id === equipoId ? 'activo' : ''}">
      ${mascotaDe(r.salud)} ${r.nombre}<br>${r.salud}%
    </a>`).join('');
}

function celebrar(reg) {
  const yo = reg.equipo_id === equipoId;
  const nombre = (resumen.find(r => r.equipo_id === reg.equipo_id) || {}).nombre || 'Equipo ' + reg.equipo_id;
  const cuando = reg.dias === 0 ? 'registrado el mismo día' : reg.dias === 1 ? 'registrado al día siguiente' : `a ${reg.dias} días`;
  const aviso = $('#aviso');
  aviso.textContent = `💧+${reg.puntos} ${nombre} · ${cuando}`;
  aviso.hidden = false;
  clearTimeout(celebrar.t);
  celebrar.t = setTimeout(() => (aviso.hidden = true), 5000);
  if (!yo) return;
  const m = $('#mascota');
  m.classList.remove('salta');
  void m.offsetWidth; // reinicia la animación
  m.classList.add('salta');
  confetti({
    particleCount: reg.dias === 0 ? 160 : 70,
    spread: 80,
    origin: { y: 0.4 },
    colors: ['#f7d51d', '#92cc41', '#f4f1de'],
    disableForReducedMotion: true,
  });
}

async function iniciar() {
  const url = new URL('registrar.html?e=' + equipoId, location.href).href;
  $('#qr').src = 'https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=0&data=' + encodeURIComponent(url);
  $('#qr-link').href = url;

  await cargar();
  pintar();

  sb.channel('registros-tv')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'registros' }, async ({ new: reg }) => {
      await cargar();
      pintar(reg.id);
      celebrar(reg);
    })
    .subscribe();
}

iniciar();
