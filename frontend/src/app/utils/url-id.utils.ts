/**
 * Ofusca los ids numéricos que viajan en las URLs del frontend.
 *
 * No es un hash criptográfico: solo evita exponer ids secuenciales
 * (por ejemplo `/materias/1`) manteniendo la navegación reversible.
 * Los ids que se envían al backend siguen siendo numéricos.
 */
const CLAVE = 0x9e3779b1;
const MULTIPLICADOR = 0x85ebca6b;
const PREFIJO = 'x';
const PATRON_TOKEN = /^x[0-9a-z]{1,7}$/;
const ID_MAXIMO = 0xffffffff;

const INVERSO = inversoImpar(MULTIPLICADOR);

// Inverso multiplicativo módulo 2^32 (Newton); permite revertir la mezcla.
function inversoImpar(valor: number): number {
  let inverso = valor;
  for (let i = 0; i < 5; i += 1) {
    inverso = Math.imul(inverso, 2 - Math.imul(valor, inverso));
  }
  return inverso >>> 0;
}

export function codificarId(id: number): string {
  if (!Number.isSafeInteger(id) || id <= 0 || id > ID_MAXIMO) {
    return '';
  }

  const mezclado = Math.imul((id ^ CLAVE) >>> 0, MULTIPLICADOR) >>> 0;
  return `${PREFIJO}${mezclado.toString(36)}`;
}

export function decodificarId(valor: string | null | undefined): number | null {
  if (!valor) {
    return null;
  }

  const texto = valor.trim().toLowerCase();

  // Compatibilidad con enlaces antiguos del tipo `/materias/1`.
  if (/^\d+$/.test(texto)) {
    const id = Number(texto);
    return id > 0 && Number.isSafeInteger(id) ? id : null;
  }

  if (!PATRON_TOKEN.test(texto)) {
    return null;
  }

  const mezclado = Number.parseInt(texto.slice(PREFIJO.length), 36);
  if (!Number.isFinite(mezclado)) {
    return null;
  }

  const id = (((Math.imul(mezclado, INVERSO) >>> 0) ^ CLAVE) >>> 0);
  return id > 0 && codificarId(id) === texto ? id : null;
}
