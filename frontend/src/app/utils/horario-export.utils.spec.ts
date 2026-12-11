import {
  FilaHorarioExportacion,
  TextosDocumentoHorario,
  construirNombreArchivoHorario,
  construirPdfHorario,
  ordenarFilasHorario
} from './horario-export.utils';

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

const TEXTOS: TextosDocumentoHorario = {
  titulo: 'Horario académico',
  generadoEl: 'Generado el',
  opcion: 'Opción',
  de: 'de',
  dia: 'Día',
  hora: 'Hora',
  sigla: 'Sigla',
  materia: 'Materia',
  docente: 'Docente',
  paralelo: 'Paralelo',
  pagina: 'Página',
  sinDato: 'dato no disponible'
};

const FILA: FilaHorarioExportacion = {
  codigo: 'INF-101',
  materia: 'Programación I',
  docente: 'Ana Torres',
  paralelo: 1,
  dia: 'Lunes',
  horaInicio: '08:00',
  horaFin: '10:00'
};

function leerPdf(blob: Blob): Promise<{ bytes: Uint8Array; texto: string }> {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();

    lector.onload = () => {
      const bytes = new Uint8Array(lector.result as ArrayBuffer);

      resolve({
        bytes,
        texto: new TextDecoder('latin1').decode(bytes)
      });
    };
    lector.onerror = () => reject(lector.error);
    lector.readAsArrayBuffer(blob);
  });
}

describe('horario-export.utils', () => {
  it('genera un PDF válido con contenido y metadatos del horario', async () => {
    const pdf = construirPdfHorario(
      [FILA],
      TEXTOS,
      'es',
      new Date(2026, 11, 9, 10, 30),
      2,
      3,
      DIAS
    );
    const { bytes, texto } = await leerPdf(pdf);

    expect(pdf.type).toBe('application/pdf');
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-');
    expect(bytes.length).toBeGreaterThan(1_000);
    expect(texto).toContain('INF-101');
    expect(texto).toContain('Programaci');
    expect(texto).toContain('Ana Torres');
    expect(texto).toContain('Lunes');
    expect(texto).toContain('08:00');
    expect(texto).toContain('Opción 2 de 3');
    expect(texto).toContain('/Title');
  });

  it('ordena los bloques por día y hora de inicio', () => {
    const filas: FilaHorarioExportacion[] = [
      { ...FILA, dia: 'Martes', horaInicio: '08:00', materia: 'B' },
      { ...FILA, dia: 'Lunes', horaInicio: '14:00', materia: 'C' },
      { ...FILA, dia: 'Lunes', horaInicio: '08:00', materia: 'A' }
    ];

    expect(ordenarFilasHorario(filas, DIAS).map(fila => fila.materia))
      .toEqual(['A', 'C', 'B']);
  });

  it('usa un marcador neutral y una sola leyenda para datos ausentes', async () => {
    const pdf = construirPdfHorario(
      [{
        ...FILA,
        codigo: '',
        docente: '',
        paralelo: null
      }],
      TEXTOS,
      'es',
      new Date(2026, 11, 9),
      1,
      1,
      DIAS
    );
    const { texto } = await leerPdf(pdf);

    expect(texto).toContain('dato no disponible');
    expect(texto).not.toContain('información no disponible');
  });

  it('genera un nombre de archivo PDF con fecha local', () => {
    expect(construirNombreArchivoHorario(new Date(2026, 11, 9)))
      .toBe('horario-unihub-2026-12-09.pdf');
  });

  it('usa las etiquetas en inglés cuando corresponde', async () => {
    const pdf = construirPdfHorario(
      [FILA],
      {
        ...TEXTOS,
        titulo: 'Academic schedule',
        generadoEl: 'Generated on',
        opcion: 'Option',
        de: 'of',
        dia: 'Day',
        hora: 'Time',
        sigla: 'Code',
        materia: 'Subject',
        docente: 'Teacher',
        paralelo: 'Parallel',
        pagina: 'Page',
        sinDato: 'data not available'
      },
      'en',
      new Date(2026, 11, 9),
      1,
      2,
      ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    );
    const { texto } = await leerPdf(pdf);

    expect(texto).toContain('Academic schedule');
    expect(texto).toContain('Option 1 of 2');
    expect(texto).toContain('Page');
  });

  it('mantiene el calendario semanal en una sola pagina y el anexo separado', async () => {
    const filas: FilaHorarioExportacion[] = [
      FILA,
      {
        ...FILA,
        codigo: 'MAT-202',
        materia: 'Matematica II',
        dia: 'Martes',
        horaInicio: '14:00',
        horaFin: '15:30'
      }
    ];

    const pdf = construirPdfHorario(
      filas,
      TEXTOS,
      'es',
      new Date(2026, 11, 9),
      1,
      1,
      DIAS
    );

    const { texto } = await leerPdf(pdf);

    // El primer contenido de paginas es el calendario; el segundo, el anexo.
    const paginas = Number(texto.match(/\/Count\s+(\d+)/)?.[1] ?? 0);

    expect(paginas).toBe(2);
    expect(texto).toContain('08:00');
    expect(texto).toContain('15:30');
    expect(texto).toContain('MAT-202');
    expect(texto).toContain('Detalle completo del horario');
  });
  it('genera varias páginas cuando el horario es extenso', async () => {
    const filas = Array.from({ length: 120 }, (_, indice) => ({
      ...FILA,
      materia: `Materia ${indice + 1}`,
      dia: DIAS[indice % DIAS.length],
      horaInicio: `${String(7 + (indice % 12)).padStart(2, '0')}:00`,
      horaFin: `${String(8 + (indice % 12)).padStart(2, '0')}:00`
    }));
    const pdf = construirPdfHorario(
      filas,
      TEXTOS,
      'es',
      new Date(2026, 11, 9),
      1,
      1,
      DIAS
    );
    const { texto } = await leerPdf(pdf);
    const paginas = Number(texto.match(/\/Count\s+(\d+)/)?.[1] ?? 1);

    expect(paginas).toBeGreaterThan(1);
  });
});
