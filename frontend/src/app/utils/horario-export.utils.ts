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

const MARGEN_MM = 14;
const ANCHO_UTIL_MM = 182;
const PLACEHOLDER = '—';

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
    if (porInicio !== 0) {
      return porInicio;
    }

    const porFin = a.horaFin.localeCompare(b.horaFin);
    if (porFin !== 0) {
      return porFin;
    }

    return a.materia.localeCompare(b.materia);
  });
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
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });
  const filasOrdenadas = ordenarFilasHorario(filas, dias);
  const fechaTexto = fecha.toLocaleString(idioma === 'en' ? 'en-US' : 'es-ES', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
  const anchoPagina = documento.internal.pageSize.getWidth();
  const altoPagina = documento.internal.pageSize.getHeight();

  dibujarEncabezado(
    documento,
    textos,
    fechaTexto,
    numeroOpcion,
    totalOpciones,
    anchoPagina
  );

  const leyenda = filasOrdenadas.some(tieneDatosFaltantes)
    ? `${PLACEHOLDER} = ${textos.sinDato}`
    : '';
  const notas = [nota, leyenda].filter(Boolean).join(' · ');
  let inicioTabla = 49;

  if (notas) {
    documento.setFont('helvetica', 'normal');
    documento.setFontSize(8);
    documento.setTextColor(79, 93, 115);
    const lineas = documento.splitTextToSize(notas, ANCHO_UTIL_MM) as string[];
    documento.text(lineas, MARGEN_MM, inicioTabla);
    inicioTabla += lineas.length * 3.8 + 3;
  }

  autoTable(documento, {
    startY: inicioTabla,
    margin: {
      left: MARGEN_MM,
      right: MARGEN_MM,
      bottom: 18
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
    theme: 'grid',
    showHead: 'everyPage',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 2.3,
      overflow: 'linebreak',
      textColor: [30, 45, 70],
      lineColor: [225, 232, 243],
      lineWidth: 0.15
    },
    headStyles: {
      fillColor: [11, 60, 140],
      textColor: 255,
      fontStyle: 'bold',
      fontSize: 8,
      halign: 'left'
    },
    alternateRowStyles: {
      fillColor: [248, 251, 255]
    },
    columnStyles: {
      0: { cellWidth: 23 },
      1: { cellWidth: 29 },
      2: { cellWidth: 22 },
      5: { cellWidth: 18 }
    }
  });

  const totalPaginas = documento.getNumberOfPages();

  for (let pagina = 1; pagina <= totalPaginas; pagina++) {
    documento.setPage(pagina);
    documento.setFont('helvetica', 'normal');
    documento.setFontSize(7.5);
    documento.setTextColor(120, 130, 145);
    documento.text(
      `UniHub · ${textos.pagina} ${pagina} ${textos.de} ${totalPaginas}`,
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

function dibujarEncabezado(
  documento: jsPDF,
  textos: TextosDocumentoHorario,
  fechaTexto: string,
  numeroOpcion: number,
  totalOpciones: number,
  anchoPagina: number
): void {
  documento.setFillColor(11, 60, 140);
  documento.rect(0, 0, anchoPagina, 3, 'F');

  documento.setFont('helvetica', 'bold');
  documento.setFontSize(9);
  documento.setTextColor(227, 168, 43);
  documento.text('UNIHUB', MARGEN_MM, 16);

  documento.setFont('helvetica', 'bold');
  documento.setFontSize(20);
  documento.setTextColor(11, 36, 71);
  documento.text(textos.titulo, MARGEN_MM, 26);

  documento.setFont('helvetica', 'normal');
  documento.setFontSize(9);
  documento.setTextColor(79, 93, 115);
  documento.text(`${textos.generadoEl}: ${fechaTexto}`, MARGEN_MM, 33);

  if (totalOpciones > 0) {
    documento.text(
      `${textos.opcion} ${numeroOpcion} ${textos.de} ${totalOpciones}`,
      MARGEN_MM,
      38
    );
  }

  documento.setDrawColor(227, 168, 43);
  documento.setLineWidth(0.7);
  documento.line(MARGEN_MM, 42, anchoPagina - MARGEN_MM, 42);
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
