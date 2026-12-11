import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface FilaHorarioExportacion {
  codigo: string;
  materia: string;
  docente: string;
  paralelo: number | null;
  dia: string;
  horaInicio: string;
  horaFin: string;
}

export interface TextosDocumentoHorario {
  titulo: string;
  generadoEl: string;
  opcion: string;
  de: string;
  dia: string;
  hora: string;
  sigla: string;
  materia: string;
  docente: string;
  paralelo: string;
  pagina: string;
  sinDato: string;
}

interface BloqueHorario {
  fila: FilaHorarioExportacion;
  inicio: number;
  fin: number;
}

interface BloqueVisible extends BloqueHorario {
  inicioVisible: number;
  finVisible: number;
}

const MARGEN_MM = 12;
const ANCHO_HORA_MM = 19;
const INICIO_CUADRICULA_MM = 53;
const ALTO_CUADRICULA_MM = 142;
const PLACEHOLDER = '-';

const COLORES: [number, number, number][] = [
  [228, 239, 255],
  [229, 245, 237],
  [255, 241, 222],
  [242, 233, 255],
  [255, 233, 237],
  [226, 244, 248]
];

export function construirNombreArchivoHorario(fecha: Date): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');
  return `horario-unihub-${anio}-${mes}-${dia}.pdf`;
}

export function ordenarFilasHorario(
  filas: readonly FilaHorarioExportacion[],
  dias: readonly string[]
): FilaHorarioExportacion[] {
  const indiceDia = new Map(
    dias.map((dia, indice) => [normalizarDia(dia), indice])
  );

  return [...filas].sort((a, b) => {
    const posicionA = indiceDia.get(normalizarDia(a.dia)) ?? dias.length;
    const posicionB = indiceDia.get(normalizarDia(b.dia)) ?? dias.length;

    if (posicionA !== posicionB) {
      return posicionA - posicionB;
    }

    const porInicio = a.horaInicio.localeCompare(b.horaInicio);
    if (porInicio !== 0) return porInicio;

    const porFin = a.horaFin.localeCompare(b.horaFin);
    if (porFin !== 0) return porFin;

    return a.materia.localeCompare(b.materia);
  });
}

function formatearFechaDocumento(
  fecha: Date,
  idioma: 'es' | 'en'
): string {
  return fecha.toLocaleString(
    idioma === 'en' ? 'en-US' : 'es-ES',
    {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    }
  );
}

export function construirPdfHorario(
  filas: readonly FilaHorarioExportacion[],
  textos: TextosDocumentoHorario,
  idioma: 'es' | 'en',
  fecha: Date,
  numeroOpcion: number,
  totalOpciones: number,
  dias: readonly string[],
  nota?: string
): Blob {
  const documento = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  });

  const filasOrdenadas = ordenarFilasHorario(filas, dias);
  const bloques = obtenerBloquesValidos(filasOrdenadas);
  const fechaTexto = formatearFechaDocumento(fecha, idioma);

  const diasCalendario = obtenerDiasCalendario(filasOrdenadas, dias);

  const { inicioGeneral, finGeneral } = obtenerRangoHorario(bloques);

  // El calendario semanal completo siempre ocupa una sola pagina.
  dibujarEncabezado(
    documento,
    textos,
    fechaTexto,
    numeroOpcion,
    totalOpciones
  );

  dibujarCuadricula(
    documento,
    bloques,
    diasCalendario,
    textos,
    inicioGeneral,
    Math.max(inicioGeneral + 30, finGeneral)
  );

  dibujarAnexoHorario(
    documento,
    filasOrdenadas,
    textos,
    idioma,
    nota,
    fechaTexto,
    numeroOpcion,
    totalOpciones
  );

  const totalPaginas = documento.getNumberOfPages();
  const altoPagina = documento.internal.pageSize.getHeight();

  for (let pagina = 1; pagina <= totalPaginas; pagina++) {
    documento.setPage(pagina);
    documento.setFont('helvetica', 'normal');
    documento.setFontSize(8);
    documento.setTextColor(120, 130, 145);
    documento.text(
      `UniHub | ${textos.pagina} ${pagina} ${textos.de} ${totalPaginas}`,
      MARGEN_MM,
      altoPagina - 7
    );
  }

  documento.setPage(1);
  documento.setProperties({
    title: textos.titulo,
    subject: textos.titulo,
    author: 'UniHub',
    creator: 'UniHub'
  });

  return documento.output('blob');
}

function dibujarAnexoHorario(
  documento: jsPDF,
  filasOrdenadas: readonly FilaHorarioExportacion[],
  textos: TextosDocumentoHorario,
  idioma: 'es' | 'en',
  nota: string | undefined,
  fechaTexto: string,
  numeroOpcion: number,
  totalOpciones: number
): void {
  // El anexo conserva todos los datos, incluso los bloques pequenos
  // o las clases que coinciden parcialmente en el mismo horario.
  documento.addPage();

  dibujarEncabezado(
    documento,
    textos,
    fechaTexto,
    numeroOpcion,
    totalOpciones
  );

  documento.setFont('helvetica', 'bold');
  documento.setFontSize(12);
  documento.setTextColor(11, 36, 71);
  documento.text(
    idioma === 'en' ? 'Full schedule details' : 'Detalle completo del horario',
    MARGEN_MM,
    49
  );

  const inicioTabla = dibujarNotasAnexo(
    documento,
    filasOrdenadas,
    textos,
    nota
  );

  dibujarTablaDetalle(documento, filasOrdenadas, textos, inicioTabla);
}

function dibujarNotasAnexo(
  documento: jsPDF,
  filasOrdenadas: readonly FilaHorarioExportacion[],
  textos: TextosDocumentoHorario,
  nota: string | undefined
): number {
  const leyenda = filasOrdenadas.some(tieneDatosFaltantes)
    ? `${PLACEHOLDER} = ${textos.sinDato}`
    : '';

  const notas = [nota, leyenda].filter(Boolean).join(' | ');
  let inicioTabla = 55;

  if (notas) {
    documento.setFont('helvetica', 'normal');
    documento.setFontSize(8);
    documento.setTextColor(79, 93, 115);

    const lineas = documento.splitTextToSize(
      notas,
      documento.internal.pageSize.getWidth() - MARGEN_MM * 2
    ) as string[];

    documento.text(lineas, MARGEN_MM, inicioTabla);
    inicioTabla += lineas.length * 4 + 3;
  }

  return inicioTabla;
}

function obtenerDiasCalendario(
  filasOrdenadas: readonly FilaHorarioExportacion[],
  dias: readonly string[]
): string[] {
  const diasVisibles = dias.filter((dia, indice) =>
    indice < 5 ||
    filasOrdenadas.some(fila =>
      normalizarDia(fila.dia) === normalizarDia(dia)
    )
  );

  for (const fila of filasOrdenadas) {
    if (
      fila.dia.trim() &&
      !diasVisibles.some(dia =>
        normalizarDia(dia) === normalizarDia(fila.dia)
      )
    ) {
      diasVisibles.push(fila.dia);
    }
  }

  const diasCalendario = diasVisibles.length > 0
    ? diasVisibles
    : [...dias];

  return diasCalendario;
}

function obtenerRangoHorario(
  bloques: readonly BloqueHorario[]
): { inicioGeneral: number; finGeneral: number } {
  const inicioMinimo = bloques.length
    ? Math.min(...bloques.map(bloque => bloque.inicio))
    : 480;

  const finMaximo = bloques.length
    ? Math.max(...bloques.map(bloque => bloque.fin))
    : 900;

  const inicioGeneral = Math.floor(inicioMinimo / 30) * 30;
  const finGeneral = Math.ceil(finMaximo / 30) * 30;

  return { inicioGeneral, finGeneral };
}

function obtenerEstilosTablaDetalle() {
  return {
    theme: 'grid' as const,
    showHead: 'everyPage' as const,
    styles: {
      font: 'helvetica',
      fontSize: 8,
      cellPadding: 2.2,
      overflow: 'linebreak' as const,
      textColor: [30, 45, 70] as [number, number, number],
      lineColor: [225, 232, 243] as [number, number, number],
      lineWidth: 0.15
    },
    headStyles: {
      fillColor: [11, 60, 140] as [number, number, number],
      textColor: 255,
      fontStyle: 'bold' as const
    },
    alternateRowStyles: {
      fillColor: [248, 251, 255] as [number, number, number]
    }
  };
}

function dibujarTablaDetalle(
  documento: jsPDF,
  filasOrdenadas: readonly FilaHorarioExportacion[],
  textos: TextosDocumentoHorario,
  inicioTabla: number
): void {
  autoTable(documento, {
    startY: inicioTabla,
    margin: {
      left: MARGEN_MM,
      right: MARGEN_MM,
      top: 14,
      bottom: 17
    },
    head: [[
      textos.dia,
      textos.hora,
      textos.sigla,
      textos.materia,
      textos.docente,
      textos.paralelo
    ]],
    body: filasOrdenadas.map(fila => [
      valorVisible(fila.dia),
      valorVisible(
        fila.horaInicio && fila.horaFin
          ? `${fila.horaInicio} - ${fila.horaFin}`
          : ''
      ),
      valorVisible(fila.codigo),
      valorVisible(fila.materia),
      valorVisible(fila.docente),
      fila.paralelo && fila.paralelo > 0
        ? String(fila.paralelo)
        : PLACEHOLDER
    ]),
    ...obtenerEstilosTablaDetalle()
  });
}

function obtenerBloquesValidos(
  filas: readonly FilaHorarioExportacion[]
): BloqueHorario[] {
  const bloques: BloqueHorario[] = [];

  for (const fila of filas) {
    const inicio = convertirMinutos(fila.horaInicio);
    const fin = convertirMinutos(fila.horaFin);

    if (inicio !== null && fin !== null && fin > inicio) {
      bloques.push({ fila, inicio, fin });
    }
  }

  return bloques;
}

function convertirMinutos(hora: string): number | null {
  const coincidencia = /^(\d{1,2}):([0-5]\d)$/.exec(hora.trim());
  if (!coincidencia) return null;

  const horas = Number(coincidencia[1]);
  const minutos = Number(coincidencia[2]);

  if (horas > 23) return null;

  return horas * 60 + minutos;
}

function formatearHora(minutos: number): string {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return `${String(horas).padStart(2, '0')}:${String(resto).padStart(2, '0')}`;
}

function dibujarEncabezado(
  documento: jsPDF,
  textos: TextosDocumentoHorario,
  fechaTexto: string,
  numeroOpcion: number,
  totalOpciones: number
): void {
  const ancho = documento.internal.pageSize.getWidth();

  documento.setFillColor(11, 60, 140);
  documento.rect(0, 0, ancho, 3, 'F');

  documento.setFont('helvetica', 'bold');
  documento.setFontSize(9);
  documento.setTextColor(190, 135, 35);
  documento.text('UNIHUB', MARGEN_MM, 15);

  documento.setFontSize(19);
  documento.setTextColor(11, 36, 71);
  documento.text(textos.titulo, MARGEN_MM, 26);

  documento.setFont('helvetica', 'normal');
  documento.setFontSize(9);
  documento.setTextColor(79, 93, 115);
  documento.text(
    `${textos.generadoEl}: ${fechaTexto}`,
    MARGEN_MM,
    34
  );

  if (totalOpciones > 0) {
    documento.text(
      `${textos.opcion} ${numeroOpcion} ${textos.de} ${totalOpciones}`,
      MARGEN_MM,
      40
    );
  }

  documento.setDrawColor(227, 168, 43);
  documento.setLineWidth(0.6);
  documento.line(MARGEN_MM, 44, ancho - MARGEN_MM, 44);
}

function dibujarCuadricula(
  documento: jsPDF,
  bloques: readonly BloqueHorario[],
  dias: readonly string[],
  textos: TextosDocumentoHorario,
  inicioPagina: number,
  finPagina: number
): void {
  const anchoPagina = documento.internal.pageSize.getWidth();
  const anchoDisponible = anchoPagina - MARGEN_MM * 2;
  const anchoDias = anchoDisponible - ANCHO_HORA_MM;
  const anchoDia = anchoDias / Math.max(dias.length, 1);
  const duracion = finPagina - inicioPagina;

  const posicionY = (minuto: number): number =>
    INICIO_CUADRICULA_MM +
    ((minuto - inicioPagina) / duracion) * ALTO_CUADRICULA_MM;

  documento.setFillColor(11, 60, 140);
  documento.rect(
    MARGEN_MM,
    INICIO_CUADRICULA_MM - 9,
    anchoDisponible,
    9,
    'F'
  );

  documento.setFont('helvetica', 'bold');
  documento.setFontSize(8);
  documento.setTextColor(255, 255, 255);

  documento.text(
    textos.hora,
    MARGEN_MM + 2,
    INICIO_CUADRICULA_MM - 3
  );

  dias.forEach((dia, indice) => {
    const x = MARGEN_MM + ANCHO_HORA_MM + indice * anchoDia;

    documento.text(
      dia,
      x + anchoDia / 2,
      INICIO_CUADRICULA_MM - 3,
      { align: 'center' }
    );
  });

  documento.setDrawColor(215, 224, 237);
  documento.setLineWidth(0.15);

  for (let indice = 0; indice <= dias.length; indice++) {
    const x = MARGEN_MM + ANCHO_HORA_MM + indice * anchoDia;
    documento.line(
      x,
      INICIO_CUADRICULA_MM,
      x,
      INICIO_CUADRICULA_MM + ALTO_CUADRICULA_MM
    );
  }

  documento.setFont('helvetica', 'normal');
  documento.setFontSize(7);
  documento.setTextColor(85, 101, 120);

  for (
    let minuto = inicioPagina;
    minuto <= finPagina;
    minuto += 30
  ) {
    const y = posicionY(minuto);

    documento.setDrawColor(
      minuto % 60 === 0 ? 202 : 232,
      minuto % 60 === 0 ? 213 : 237,
      minuto % 60 === 0 ? 226 : 244
    );

    documento.line(
      MARGEN_MM + ANCHO_HORA_MM,
      y,
      MARGEN_MM + anchoDisponible,
      y
    );

    documento.text(
      formatearHora(minuto),
      MARGEN_MM + 2,
      Math.min(y + 2.5, INICIO_CUADRICULA_MM + ALTO_CUADRICULA_MM)
    );
  }

  for (let indiceDia = 0; indiceDia < dias.length; indiceDia++) {
    const dia = dias[indiceDia];
    const visibles: BloqueVisible[] = bloques
      .filter(bloque =>
        normalizarDia(bloque.fila.dia) === normalizarDia(dia) &&
        bloque.inicio < finPagina &&
        bloque.fin > inicioPagina
      )
      .map(bloque => ({
        ...bloque,
        inicioVisible: Math.max(bloque.inicio, inicioPagina),
        finVisible: Math.min(bloque.fin, finPagina)
      }))
      .sort((a, b) =>
        a.inicioVisible - b.inicioVisible ||
        a.finVisible - b.finVisible
      );

    dibujarBloquesDia(
      documento,
      visibles,
      textos,
      MARGEN_MM + ANCHO_HORA_MM + indiceDia * anchoDia,
      anchoDia,
      posicionY
    );
  }
}

function dibujarBloquesDia(
  documento: jsPDF,
  bloques: readonly BloqueVisible[],
  textos: TextosDocumentoHorario,
  xDia: number,
  anchoDia: number,
  posicionY: (minuto: number) => number
): void {
  let grupo: BloqueVisible[] = [];
  let finGrupo = -1;

  const dibujarGrupo = (): void => {
    if (grupo.length === 0) return;

    const finalesCarriles: number[] = [];
    const asignaciones: number[] = [];

    for (const bloque of grupo) {
      let carril = finalesCarriles.findIndex(
        fin => fin <= bloque.inicioVisible
      );

      if (carril === -1) {
        carril = finalesCarriles.length;
        finalesCarriles.push(bloque.finVisible);
      } else {
        finalesCarriles[carril] = bloque.finVisible;
      }

      asignaciones.push(carril);
    }

    const anchoCarril = (anchoDia - 2) / finalesCarriles.length;

    grupo.forEach((bloque, indice) => {
      const x = xDia + 1 + asignaciones[indice] * anchoCarril;
      const y = posicionY(bloque.inicioVisible) + 0.4;
      const alto = Math.max(
        0.5,
        posicionY(bloque.finVisible) - posicionY(bloque.inicioVisible) - 0.8
      );
      const ancho = Math.max(0.5, anchoCarril - 0.8);

      dibujarTarjetaMateria(
        documento,
        bloque.fila,
        textos,
        x,
        y,
        ancho,
        alto
      );
    });
  };

  for (const bloque of bloques) {
    if (grupo.length > 0 && bloque.inicioVisible >= finGrupo) {
      dibujarGrupo();
      grupo = [];
      finGrupo = -1;
    }

    grupo.push(bloque);
    finGrupo = Math.max(finGrupo, bloque.finVisible);
  }

  dibujarGrupo();
}

function dibujarTarjetaMateria(
  documento: jsPDF,
  fila: FilaHorarioExportacion,
  textos: TextosDocumentoHorario,
  x: number,
  y: number,
  ancho: number,
  alto: number
): void {
  const clave = `${fila.codigo}|${fila.materia}`;
  let hash = 0;

  for (const caracter of clave) {
    hash = (hash * 31 + caracter.charCodeAt(0)) >>> 0;
  }

  const color = COLORES[hash % COLORES.length];

  documento.setFillColor(...color);
  documento.setDrawColor(170, 189, 215);
  documento.setLineWidth(0.15);
  documento.roundedRect(x, y, ancho, alto, 0.7, 0.7, 'FD');

  if (ancho < 8 || alto < 5) return;

  const margen = 1.4;
  const anchoTexto = ancho - margen * 2;
  const paso = 3.1;
  const limiteY = y + alto - 1.2;
  let cursorY = y + 3.3;

  const escribir = (valor: string, negrita: boolean): void => {
    if (!valor.trim() || cursorY > limiteY) return;

    documento.setFont(
      'helvetica',
      negrita ? 'bold' : 'normal'
    );
    documento.setFontSize(negrita ? 7.1 : 6.5);
    documento.setTextColor(20, 42, 72);

    const lineas = documento.splitTextToSize(
      valor,
      anchoTexto
    ) as string[];

    for (const linea of lineas) {
      if (cursorY > limiteY) break;
      documento.text(linea, x + margen, cursorY);
      cursorY += paso;
    }
  };

  escribir(valorVisible(fila.codigo), true);
  escribir(valorVisible(fila.materia), true);
  escribir(`${fila.horaInicio} - ${fila.horaFin}`, false);
  escribir(`${textos.docente}: ${valorVisible(fila.docente)}`, false);
  escribir(
    `${textos.paralelo}: ${
      fila.paralelo && fila.paralelo > 0
        ? fila.paralelo
        : PLACEHOLDER
    }`,
    false
  );
}

function valorVisible(valor: string): string {
  return valor.trim() || PLACEHOLDER;
}

function tieneDatosFaltantes(fila: FilaHorarioExportacion): boolean {
  return !fila.codigo.trim() ||
    !fila.materia.trim() ||
    !fila.docente.trim() ||
    !fila.paralelo ||
    fila.paralelo <= 0 ||
    !fila.dia.trim() ||
    !fila.horaInicio.trim() ||
    !fila.horaFin.trim();
}

function normalizarDia(dia: string): string {
  return dia
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}