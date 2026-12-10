// Clave publicable: es pública por diseño; RLS protege las tablas.
const SUPABASE_URL = 'https://lpkbloajafjmzxudxbpc.supabase.co';
const SUPABASE_KEY = 'sb_publishable_cuggnbXmKiohX4JG_fo5tQ_nf4GDxTF';
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Fecha de hoy en Chile, YYYY-MM-DD.
const hoyChile = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Santiago' });

// Resta días a una fecha YYYY-MM-DD.
function restarDias(fecha, n) {
  const d = new Date(fecha + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

// Mismas reglas que el trigger de la base (docs/plan.md).
const puntosPorDias = d => (d === 0 ? 3 : d <= 2 ? 2 : d <= 6 ? 1 : 0);
const saludDe = (puntos, meta) => Math.min(100, Math.round(puntos / (meta * 3) * 100));
const mascotaDe = s => (s < 20 ? '🥀' : s < 40 ? '🌱' : s < 60 ? '🌿' : s < 80 ? '🌳' : '🌸');
