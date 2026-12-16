import { LoadingState } from '../../../../../components/loading-state/loading-state';
import { ConfirmationDialogComponent } from '../../../../../components/confirmation-dialog/confirmation-dialog.component';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  OnInit,
  signal,
  viewChild
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, finalize, startWith, Subject, switchMap, tap } from 'rxjs';

import { MaterialResponse } from '../../../../../models/material.model';
import { ApiService } from '../../../../../services/api';
import { AuthService } from '../../../../../services/auth.service';
import { LanguageService } from '../../../../../services/language.service';
import { SolicitudReporteService } from '../../../../../services/solicitud-reporte.service';
import { MESSAGES } from '../../../../../strings/materias/materias.messages';
import { MESSAGES_EN } from '../../../../../strings/materias/materias-ingles.messages';
import { AgregarMaterialModalComponent } from './agregar-material-modal/agregar-material-modal.component';

import { MATERIAL_BATCH_SIZE } from '../../../../../config/progressive-rendering';

export interface MaterialAcademico {
  id: string;
  linkMaterial: string;
  estado: string;
  titulo: string;
  descripcion: string;
  docente: { id: string; nombre: string };
  semestre: { id: string; etiqueta: string } | null;
  tipo: { id: string; etiqueta: string; etiquetaEn?: string };
}

@Component({
  selector: 'app-materiales',
  standalone: true,
  templateUrl: './materiales.component.html',
  styleUrl: './materiales.component.css',
  imports: [LoadingState, AgregarMaterialModalComponent, ConfirmationDialogComponent]
})
export class MaterialesComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly authService = inject(AuthService);
  private readonly solicitudReporteService = inject(SolicitudReporteService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly languageService = inject(LanguageService);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly recargar = new Subject<void>();
  private cargaId = 0;

  readonly idMateria = input.required<number>();
  readonly materiales = signal<MaterialAcademico[]>([]);
  readonly catalogo = signal<MaterialAcademico[]>([]);
  readonly cargando = signal(true);
  readonly errorCarga = signal(false);
  readonly procesandoAccion = signal(false);
  readonly mensajeAccion = signal('');
  readonly errorAccion = signal(false);
  readonly vistaPreviaUrl = signal<string | null>(null);
  readonly vistaPreviaUrlSegura = computed(() => {
    const url = this.vistaPreviaUrl();
    return url ? this.sanitizer.bypassSecurityTrustResourceUrl(url) : null;
  });
  readonly vistaPreviaEsPdf = signal(false);
  readonly vistaPreviaTitulo = signal('');
  readonly dialogoVistaPrevia = viewChild<ElementRef<HTMLDialogElement>>('dialogoVistaPrevia');
  readonly docenteSeleccionado = signal('');
  readonly semestreSeleccionado = signal('');
  readonly tipoSeleccionado = signal('');
  readonly modalAbierto = signal(false);
  readonly reportandoId = signal<string | null>(null);
  readonly materialPorReportar = signal<MaterialAcademico | null>(null);
  readonly reportados = signal<ReadonlySet<string>>(new Set());
  readonly mensajeReporte = signal('');
  readonly errorReporte = signal(false);

  readonly docentes = computed(() => this.opciones('docente'));
  readonly semestres = computed(() => this.opciones('semestre'));
  readonly tipos = computed(() => this.opciones('tipo'));
  readonly initialBatchSize = MATERIAL_BATCH_SIZE;
  readonly cantidadVisible = signal(MATERIAL_BATCH_SIZE);
  readonly materialesVisibles = computed(() => this.materiales().slice(0, this.cantidadVisible()));
  readonly hayMasMateriales = computed(() => this.materialesVisibles().length < this.materiales().length);

  mostrarMasMateriales(): void {
    this.cantidadVisible.update((cantidad) => cantidad + MATERIAL_BATCH_SIZE);
  }

  private readonly sincronizarDialogo = effect(() => {
    const dialogo = this.dialogoVistaPrevia()?.nativeElement;
    if (!dialogo) return;

    if (this.vistaPreviaUrl() && !dialogo.open) dialogo.showModal();
    if (!this.vistaPreviaUrl() && dialogo.open) dialogo.close();
  });

  constructor() {
    this.destroyRef.onDestroy(() => {
      const url = this.vistaPreviaUrl();
      if (url) URL.revokeObjectURL(url);
    });
  }

  ngOnInit(): void {
    this.recargar.pipe(
      startWith(undefined),
      switchMap(() => {
        const filtros = this.filtrosApi();
        const catalogoCompleto = Object.keys(filtros).length === 0;
        const cargaId = ++this.cargaId;
        this.cargando.set(true);
        this.errorCarga.set(false);

        return this.api.obtenerMateriales(this.idMateria(), filtros).pipe(
          tap(respuesta => {
            if (cargaId !== this.cargaId) return;
            const materiales = respuesta
              .filter(material => material.estado === 'ACTIVO')
              .map(material => this.mapearMaterial(material));
            this.cantidadVisible.set(MATERIAL_BATCH_SIZE);
            this.materiales.set(materiales);
            if (catalogoCompleto) this.catalogo.set(materiales);
          }),
          catchError(() => {
            if (cargaId === this.cargaId) {
              this.errorCarga.set(true);
              this.materiales.set([]);
            }
            return EMPTY;
          }),
          finalize(() => {
            if (cargaId === this.cargaId) this.cargando.set(false);
          })
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe();
  }

  get MESSAGES() {
    return this.languageService.getMessages(MESSAGES, MESSAGES_EN);
  }

  etiquetaTipo(material: MaterialAcademico): string {
    const etiquetasApi: Record<string, string> = {
      IMAGEN: this.MESSAGES.MATERIAL_TYPE_IMAGE,
      WORD: this.MESSAGES.MATERIAL_TYPE_WORD,
      PDF: this.MESSAGES.MATERIAL_TYPE_PDF,
      POWERPOINT: this.MESSAGES.MATERIAL_TYPE_POWERPOINT
    };
    if (etiquetasApi[material.tipo.id]) return etiquetasApi[material.tipo.id];
    return this.languageService.isEnglish()
      ? material.tipo.etiquetaEn ?? material.tipo.etiqueta
      : material.tipo.etiqueta;
  }

  descargar(material: MaterialAcademico): void {
    if (material.estado !== 'ACTIVO' || this.procesandoAccion()) return;

    this.procesandoAccion.set(true);
    this.mensajeAccion.set(this.MESSAGES.MATERIAL_DOWNLOAD_LOADING);
    this.errorAccion.set(false);
    this.api.descargarMaterial(Number(material.id)).pipe(
      finalize(() => this.procesandoAccion.set(false))
    ).subscribe({
      next: respuesta => {
        const archivo = respuesta.body;
        const tipoContenido = (respuesta.headers.get('Content-Type') ?? archivo?.type ?? '')
          .split(';')[0].trim().toLowerCase();
        if (!archivo || tipoContenido === 'application/json' || tipoContenido.startsWith('text/')) {
          this.mostrarErrorAccion();
          return;
        }

        const url = URL.createObjectURL(archivo);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = this.nombreArchivo(respuesta.headers.get('Content-Disposition'), material.linkMaterial);
        document.body.appendChild(enlace);
        enlace.click();
        enlace.remove();
        setTimeout(() => URL.revokeObjectURL(url), 0);
        this.mensajeAccion.set(this.MESSAGES.MATERIAL_DOWNLOAD_SUCCESS);
      },
      error: () => this.mostrarErrorAccion()
    });
  }

  estaReportado(idMaterial: string): boolean {
    return this.reportados().has(idMaterial);
  }

  get mensajeConfirmacionReporte(): string {
    const material = this.materialPorReportar();
    if (!material) return '';
    return this.MESSAGES.MATERIAL_REPORT_CONFIRM_MESSAGE.replace('{name}', material.titulo);
  }

  reportar(material: MaterialAcademico): void {
    if (
      material.estado !== 'ACTIVO'
      || this.reportandoId() !== null
      || this.estaReportado(material.id)
    ) return;

    const usuario = this.authService.obtenerUsuario();
    if (!usuario || usuario.id == null) {
      this.mostrarMensajeReporte(this.MESSAGES.MATERIAL_REPORT_LOGIN_REQUIRED, true);
      return;
    }

    this.materialPorReportar.set(material);
  }

  confirmarReporte(): void {
    const material = this.materialPorReportar();
    if (
      !material
      || material.estado !== 'ACTIVO'
      || this.reportandoId() !== null
      || this.estaReportado(material.id)
    ) return;

    const usuario = this.authService.obtenerUsuario();
    if (!usuario || usuario.id == null) {
      this.materialPorReportar.set(null);
      this.mostrarMensajeReporte(this.MESSAGES.MATERIAL_REPORT_LOGIN_REQUIRED, true);
      return;
    }

    this.reportandoId.set(material.id);
    this.mensajeReporte.set('');
    this.errorReporte.set(false);

    this.solicitudReporteService.crear({
      idMaterial: Number(material.id),
      idEstudiante: usuario.id
    }).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.reportandoId.set(null))
    ).subscribe({
      next: () => {
        this.materialPorReportar.set(null);
        this.reportados.update(reportados => new Set(reportados).add(material.id));
        this.mostrarMensajeReporte(this.MESSAGES.MATERIAL_REPORT_SUCCESS, false);
      },
      error: error => {
        this.materialPorReportar.set(null);
        this.manejarErrorReporte(error);
      }
    });
  }

  cancelarReporte(): void {
    if (this.reportandoId() !== null) return;
    this.materialPorReportar.set(null);
  }

  ver(material: MaterialAcademico): void {
    if (material.estado !== 'ACTIVO' || this.procesandoAccion()) return;
    if (material.tipo.id !== 'PDF' && material.tipo.id !== 'IMAGEN') {
      this.mensajeAccion.set(this.MESSAGES.MATERIAL_PREVIEW_UNAVAILABLE);
      this.errorAccion.set(false);
      return;
    }

    this.procesandoAccion.set(true);
    this.mensajeAccion.set(this.MESSAGES.MATERIAL_PREVIEW_LOADING);
    this.errorAccion.set(false);
    this.api.descargarMaterial(Number(material.id)).pipe(
      finalize(() => this.procesandoAccion.set(false))
    ).subscribe({
      next: respuesta => {
        const archivo = respuesta.body;
        const tipoContenido = (archivo?.type ?? '').toLowerCase();
        const esPdf = material.tipo.id === 'PDF' && tipoContenido === 'application/pdf';
        const esImagen = material.tipo.id === 'IMAGEN' && tipoContenido.startsWith('image/');
        if (!archivo || (!esPdf && !esImagen)) {
          this.mostrarErrorAccion();
          return;
        }

        this.liberarVistaPrevia();
        this.vistaPreviaEsPdf.set(esPdf);
        this.vistaPreviaTitulo.set(material.titulo);
        this.vistaPreviaUrl.set(URL.createObjectURL(archivo));
        this.mensajeAccion.set('');
      },
      error: () => this.mostrarErrorAccion()
    });
  }

  cerrarVistaPrevia(): void {
    this.liberarVistaPrevia();
  }

  actualizarDocente(event: Event): void {
    this.docenteSeleccionado.set((event.target as HTMLSelectElement).value);
    this.recargar.next();
  }

  actualizarSemestre(event: Event): void {
    this.semestreSeleccionado.set((event.target as HTMLSelectElement).value);
    this.recargar.next();
  }

  actualizarTipo(event: Event): void {
    this.tipoSeleccionado.set((event.target as HTMLSelectElement).value);
    this.recargar.next();
  }

  abrirModal(): void {
    this.modalAbierto.set(true);
  }

  cerrarModal(): void {
    this.modalAbierto.set(false);
  }

  recargarMateriales(): void {
    this.recargar.next();
  }

  private filtrosApi(): { idDocente?: number; semestre?: number; tipo?: string } {
    const docente = this.docenteSeleccionado();
    const semestre = this.semestreSeleccionado();
    const tipo = this.tipoSeleccionado();
    return {
      ...(docente ? { idDocente: Number(docente) } : {}),
      ...(semestre ? { semestre: Number(semestre) } : {}),
      ...(tipo ? { tipo } : {})
    };
  }

  private mapearMaterial(material: MaterialResponse): MaterialAcademico {
    return {
      id: String(material.id),
      linkMaterial: material.linkMaterial,
      estado: material.estado,
      titulo: material.titulo,
      descripcion: material.descripcion,
      docente: { id: String(material.idDocente), nombre: material.nombreDocente },
      semestre: material.semestreIngresado === null
        ? null
        : { id: String(material.semestreIngresado), etiqueta: String(material.semestreIngresado) },
      tipo: { id: material.tipo, etiqueta: material.tipo }
    };
  }

  private nombreArchivo(contentDisposition: string | null, linkMaterial: string): string {
    const filenameStar = contentDisposition?.match(/filename\*\s*=\s*([^;]+)/i)?.[1]
      ?.trim().replace(/^"|"$/g, '').replace(/^UTF-8''/i, '');
    const filename = filenameStar
      ? this.decodificarNombre(filenameStar)
      : contentDisposition?.match(/filename\s*=\s*(?:"([^"]+)"|([^;]+))/i)?.slice(1).find(Boolean)?.trim();
    return filename || this.nombreDesdeUrl(linkMaterial);
  }

  private decodificarNombre(nombre: string): string {
    try {
      return decodeURIComponent(nombre);
    } catch {
      return nombre;
    }
  }

  private nombreDesdeUrl(linkMaterial: string): string {
    try {
      const segmento = new URL(linkMaterial, document.baseURI).pathname.split('/').pop() ?? '';
      const nombre = this.decodificarNombre(segmento);
      return nombre.replace(/^[0-9a-fA-F]{8}(-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}-/, '') || 'material';
    } catch {
      return 'material';
    }
  }

  private mostrarErrorAccion(): void {
    this.mensajeAccion.set(this.MESSAGES.MATERIAL_ACTION_ERROR);
    this.errorAccion.set(true);
  }

  private manejarErrorReporte(error: unknown): void {
    if (!(error instanceof HttpErrorResponse)) {
      this.mostrarMensajeReporte(this.MESSAGES.MATERIAL_REPORT_ERROR, true);
      return;
    }

    switch (error.status) {
      case 400: {
        const detalle = typeof error.error === 'string' ? error.error.toLowerCase() : '';
        this.mostrarMensajeReporte(
          detalle.includes('pendiente')
            ? this.MESSAGES.MATERIAL_REPORT_DUPLICATE
            : this.MESSAGES.MATERIAL_REPORT_ERROR,
          true
        );
        return;
      }
      case 401:
        this.mostrarMensajeReporte(this.MESSAGES.MATERIAL_REPORT_SESSION_ERROR, true);
        return;
      case 403:
        this.mostrarMensajeReporte(this.MESSAGES.MATERIAL_REPORT_FORBIDDEN, true);
        return;
      case 404:
        this.mostrarMensajeReporte(this.MESSAGES.MATERIAL_REPORT_NOT_FOUND, true);
        this.recargarMateriales();
        return;
      default:
        this.mostrarMensajeReporte(this.MESSAGES.MATERIAL_REPORT_ERROR, true);
    }
  }

  private mostrarMensajeReporte(mensaje: string, esError: boolean): void {
    this.mensajeReporte.set(mensaje);
    this.errorReporte.set(esError);
  }

  private liberarVistaPrevia(): void {
    const url = this.vistaPreviaUrl();
    if (url) URL.revokeObjectURL(url);
    this.vistaPreviaUrl.set(null);
    this.vistaPreviaEsPdf.set(false);
    this.vistaPreviaTitulo.set('');
  }

  private opciones(campo: 'docente' | 'semestre' | 'tipo') {
    const opciones = new Map<string, string>();
    for (const material of this.catalogo()) {
      if (campo === 'docente') {
        opciones.set(material.docente.id, material.docente.nombre);
      } else if (campo === 'semestre') {
        if (material.semestre) opciones.set(material.semestre.id, material.semestre.etiqueta);
      } else {
        opciones.set(material.tipo.id, this.etiquetaTipo(material));
      }
    }
    return [...opciones].map(([id, etiqueta]) => ({ id, etiqueta }));
  }
}
