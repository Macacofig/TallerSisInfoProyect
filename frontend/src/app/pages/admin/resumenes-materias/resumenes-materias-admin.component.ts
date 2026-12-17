import { LoadingState } from '../../../components/loading-state/loading-state';
import { ChangeDetectorRef, Component, DestroyRef, ElementRef, inject, ViewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, finalize, forkJoin, map, Observable, switchMap, tap } from 'rxjs';

import { Materia } from '../../../models/materia';
import { ResumenMateria, ResumenMateriaActualizacionResponse } from '../../../models/resumen-materia.model';
import { ApiService } from '../../../services/api';
import { LanguageService } from '../../../services/language.service';
import { ConfirmationDialogComponent } from '../../../shared/confirmation-dialog/confirmation-dialog.component';
import { formatMathText } from '../../../utils/math-text';
import { RESUMENES_MATERIAS_MESSAGES } from '../../../strings/admin/resumenes-materias/resumenes-materias.messages';
import { RESUMENES_MATERIAS_MESSAGES_EN } from '../../../strings/admin/resumenes-materias/resumenes-materias-ingles.messages';

interface DatosResumenes {
  resumenes: ResumenMateria[];
  nombresMaterias: Map<number, string>;
}

@Component({
  selector: 'app-resumenes-materias-admin',
  standalone: true,
  imports: [LoadingState, ConfirmationDialogComponent],
  templateUrl: './resumenes-materias-admin.component.html',
  styleUrl: './resumenes-materias-admin.component.css',
})
export class ResumenesMateriasAdminComponent {
  @ViewChild('detalleDialog') private detalleDialog!: ElementRef<HTMLDialogElement>;

  private readonly apiService = inject(ApiService);
  private readonly languageService = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private botonDetalle: HTMLButtonElement | null = null;

  resumenes: ResumenMateria[] = [];
  nombresMaterias = new Map<number, string>();
  resultadoActualizacion: ResumenMateriaActualizacionResponse | null = null;
  resumenSeleccionado: ResumenMateria | null = null;
  cargando = false;
  actualizando = false;
  confirmacionAbierta = false;
  errorCarga = false;
  errorActualizacion = false;

  get mensajes() {
    return this.languageService.getMessages(
      RESUMENES_MATERIAS_MESSAGES,
      RESUMENES_MATERIAS_MESSAGES_EN
    );
  }

  get cantidadMateriasPendientes(): number {
    return this.resumenes.filter(resumen => resumen.estadoNuevaActualizacionCalificacion === true).length;
  }

  get cantidadMateriasSinCambiosPendientes(): number {
    return this.resumenes.filter(resumen => resumen.estadoNuevaActualizacionCalificacion === false).length;
  }

  get hayEstadosNoDisponibles(): boolean {
    return this.resumenes.some(resumen => resumen.estadoNuevaActualizacionCalificacion == null);
  }

  constructor() {
    this.cargarDatos();
  }

  cargarDatos(): void {
    if (this.cargando || this.actualizando) return;
    this.cargando = true;
    this.errorCarga = false;
    this.obtenerDatos()
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.changeDetector.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: datos => this.aplicarDatos(datos),
        error: () => this.errorCarga = true,
      });
  }

  abrirConfirmacion(): void {
    if (this.cargando || this.actualizando || this.confirmacionAbierta) return;
    this.confirmacionAbierta = true;
  }

  cancelarActualizacion(): void {
    this.confirmacionAbierta = false;
  }

  confirmarActualizacion(): void {
    if (!this.confirmacionAbierta || this.actualizando) return;
    this.confirmacionAbierta = false;
    this.actualizando = true;
    this.errorActualizacion = false;
    this.errorCarga = false;
    this.resultadoActualizacion = null;

    this.apiService.actualizarResumenesMaterias()
      .pipe(
        tap(resultado => this.resultadoActualizacion = resultado),
        switchMap(() => this.obtenerDatos().pipe(
          tap(datos => this.aplicarDatos(datos)),
          catchError(() => {
            this.errorCarga = true;
            return EMPTY;
          })
        )),
        catchError(() => {
          this.errorActualizacion = true;
          return EMPTY;
        }),
        finalize(() => {
          this.actualizando = false;
          this.changeDetector.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe();
  }

  obtenerNombreMateria(id: number): string {
    return this.nombresMaterias.get(id)
      ?? this.mensajes.UNKNOWN_SUBJECT.replace('{id}', String(id));
  }

  formatearResumen(texto: string | null): string {
    return texto?.trim() ? formatMathText(texto.trim()) : this.mensajes.SUMMARY_EMPTY;
  }

  estadoActualizacion(resumen: ResumenMateria): 'pending' | 'up-to-date' | 'unavailable' {
    if (resumen.estadoNuevaActualizacionCalificacion === true) return 'pending';
    if (resumen.estadoNuevaActualizacionCalificacion === false) return 'up-to-date';
    return 'unavailable';
  }

  textoEstadoActualizacion(resumen: ResumenMateria): string {
    const estado = this.estadoActualizacion(resumen);
    if (estado === 'pending') return this.mensajes.STATUS_PENDING;
    if (estado === 'up-to-date') return this.mensajes.STATUS_UP_TO_DATE;
    return this.mensajes.STATUS_UNAVAILABLE;
  }

  etiquetaVerDetalle(id: number): string {
    return this.mensajes.VIEW_DETAIL_ARIA.replace('{name}', this.obtenerNombreMateria(id));
  }

  abrirDetalle(resumen: ResumenMateria, evento: MouseEvent): void {
    if (this.detalleDialog.nativeElement.open) return;
    this.resumenSeleccionado = resumen;
    this.botonDetalle = evento.currentTarget as HTMLButtonElement;
    this.detalleDialog.nativeElement.showModal();
  }

  cerrarDetalle(): void {
    this.detalleDialog.nativeElement.close();
  }

  limpiarDetalle(): void {
    this.resumenSeleccionado = null;
    this.botonDetalle?.focus({ preventScroll: true });
    this.botonDetalle = null;
  }

  get mensajeConfirmacion(): string {
    return this.mensajes.CONFIRMATION_MESSAGE.replace(
      '{count}',
      String(this.cantidadMateriasPendientes)
    );
  }

  private obtenerDatos(): Observable<DatosResumenes> {
    return forkJoin({
      resumenes: this.apiService.obtenerResumenesMaterias(),
      materias: this.apiService.obtenerMaterias(),
    }).pipe(
      map(({ resumenes, materias }) => ({
        resumenes,
        nombresMaterias: new Map<number, string>(materias.map((materia: Materia) => [materia.id, materia.nombre] as const)),
      }))
    );
  }

  private aplicarDatos(datos: DatosResumenes): void {
    this.resumenes = datos.resumenes;
    this.nombresMaterias = datos.nombresMaterias;
  }
}
