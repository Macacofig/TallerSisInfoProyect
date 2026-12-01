const PATRON_GESTION = /^(\d{4})-(1|2|I|II)$/;

function normalizarSemestre(
  semestre: string
): 'I' | 'II' | null {

  if (semestre === '1' || semestre === 'I') {
    return 'I';
  }

  if (semestre === '2' || semestre === 'II') {
    return 'II';
  }

  return null;
}

export function obtenerGestionActual(
  fecha: Date = new Date()
): string {

  const anio =
    fecha.getFullYear();

  const semestre =
    fecha.getMonth() < 6
      ? 'I'
      : 'II';

  return `${anio}-${semestre}`;
}

/**
 * Normaliza una gestión al formato usado por el backend (AAAA-I / AAAA-II).
 * Los valores históricos con semestre numérico (AAAA-1 / AAAA-2) también
 * se convierten, de modo que la aplicación siempre envía un único formato.
 */
export function normalizarGestion(
  gestion: string
): string {

  const resultado =
    PATRON_GESTION.exec(gestion);

  if (!resultado) {
    return gestion;
  }

  const [, anio, semestre] =
    resultado;

  const semestreNormalizado =
    normalizarSemestre(semestre);

  return semestreNormalizado
    ? `${anio}-${semestreNormalizado}`
    : gestion;
}

export function formatearGestion(
  gestion: string
): string {

  return normalizarGestion(gestion);
}

export function obtenerIndiceGestion(
  gestion: string
): number {

  const resultado =
    PATRON_GESTION.exec(gestion);

  if (!resultado) {
    return -1;
  }

  const anio =
    Number(resultado[1]);

  const semestre =
    normalizarSemestre(resultado[2]) === 'II'
      ? 2
      : 1;

  return (
    anio * 2 +
    (semestre - 1)
  );
}

export function esGestionFutura(
  gestion: string,
  fecha: Date = new Date()
): boolean {

  const indiceGestion =
    obtenerIndiceGestion(gestion);

  const indiceActual =
    obtenerIndiceGestion(
      obtenerGestionActual(fecha)
    );

  return (
    indiceGestion >= 0 &&
    indiceGestion > indiceActual
  );
}

export function compararGestiones(
  primeraGestion: string,
  segundaGestion: string
): number {

  return (
    obtenerIndiceGestion(
      primeraGestion
    ) -
    obtenerIndiceGestion(
      segundaGestion
    )
  );
}
