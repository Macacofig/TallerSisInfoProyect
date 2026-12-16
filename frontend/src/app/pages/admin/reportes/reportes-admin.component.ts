import { LoadingState } from '../../../components/loading-state/loading-state';
import { ConfirmationDialogComponent } from '../../../components/confirmation-dialog/confirmation-dialog.component';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, EMPTY, finalize, Observable, startWith, Subject, switchMap } from 'rxjs';

import { SolicitudReporteResponse } from '../../../models/solicitud-reporte.model';
import { LanguageService } from '../../../services/language.service';
import { SolicitudReporteService } from '../../../services/solicitud-reporte.service';
import { REPORTES_ADMIN_MESSAGES } from '../../../strings/admin/reportes/reportes-admin.messages';
import { REPORTES_ADMIN_MESSAGES_EN } from '../../../strings/admin/reportes/reportes-admin-ingles.messages';

@Component({
  selector: 'app-reportes-admin',
  standalone: true,
  imports: [LoadingState, ConfirmationDialogComponent],
  templateUrl: './reportes-admin.component.html',
  styleUrl: './reportes-admin.component.css',
})
export class ReportesAdminComponent implements OnInit {
  private readonly service = inject(SolicitudReporteService);
  private readonly languageService = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly recargar = new Subject<void>();
  private cargaId = 0;
  private verificacionAccion: { id: number; decision: 'mantener' | 'eliminar' } | null = null;

  readonly reportes = signal<SolicitudReporteResponse[]>([]);
  readonly cargando = signal(true);
  readonly errorCarga = signal('');
  readonly mensajeAccion = signal('');
  readonly errorAccion = signal(false);
  readonly idSolicitudEnCurso = signal<number | null>(null);
  readonly reporteEnConfirmacion = signal<SolicitudReporteResponse | null>(null);
  readonly decisionEnConfirmacion = signal<'mantener' | 'eliminar' | null>(null);
  readonly dialogoAbierto = computed(() => (
    this.reporteEnConfirmacion() !== null && this.decisionEnConfirmacion() !== null
  ));

  ngOnInit(): void {
    this.recargar.pipe(
      startWith(undefined),
      switchMap(() => {
        const cargaId = ++this.cargaId;
        this.cargando.set(true);
        this.errorCarga.set('');
        return this.service.obtenerPendientes().pipe(
          catchError(error => {
            if (cargaId === this.cargaId) {
              this.manejarErrorCarga(error);
              this.resolverVerificacionAccion(null);
            }
            return EMPTY;
          }),
          finalize(() => {
            if (cargaId === this.cargaId) this.cargando.set(false);
          })
        );
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(reportes => {
      this.reportes.set(reportes);
      this.resolverVerificacionAccion(reportes);
    });
  }

  get mensajes() {
    return this.languageService.getMessages(
      REPORTES_ADMIN_MESSAGES,
      REPORTES_ADMIN_MESSAGES_EN
    );
  }

  get tituloConteo(): string {
    const plantilla = this.reportes().length === 1
      ? this.mensajes.COUNT_SINGULAR
      : this.mensajes.COUNT_PLURAL;
    return plantilla.replace('{count}', String(this.reportes().length));
  }

  get tituloConfirmacion(): string {
    return this.decisionEnConfirmacion() === 'eliminar'
      ? this.mensajes.CONFIRMATIONS.DELETE_TITLE
      : this.mensajes.CONFIRMATIONS.KEEP_TITLE;
  }

  get mensajeConfirmacion(): string {
    const reporte = this.reporteEnConfirmacion();
    const decision = this.decisionEnConfirmacion();
    if (!reporte || !decision) return '';
    const plantilla = decision === 'mantener'
      ? this.mensajes.CONFIRMATIONS.KEEP
      : this.mensajes.CONFIRMATIONS.DELETE;
    return plantilla.replace('{name}', reporte.titulo);
  }

  get textoConfirmarDecision(): string {
    return this.decisionEnConfirmacion() === 'eliminar'
      ? this.mensajes.ACTIONS.DELETE
      : this.mensajes.ACTIONS.KEEP;
  }

  get textoCancelarDecision(): string {
    return this.mensajes.CONFIRMATIONS.CANCEL;
  }

  cargarReportes(): void {
    this.recargar.next();
  }

  mantener(reporte: SolicitudReporteResponse): void {
    this.solicitarConfirmacion(reporte, 'mantener');
  }

  eliminar(reporte: SolicitudReporteResponse): void {
    this.solicitarConfirmacion(reporte, 'eliminar');
  }

  confirmarDecision(): void {
    const reporte = this.reporteEnConfirmacion();
    const decision = this.decisionEnConfirmacion();
    if (
      !reporte
      || !decision
      || !this.dialogoAbierto()
      || this.idSolicitudEnCurso() !== null
    ) return;

    const operacion: Observable<unknown> = decision === 'mantener'
      ? this.service.rechazar(reporte.id)
      : this.service.aceptar(reporte.id);

    this.mensajeAccion.set('');
    this.errorAccion.set(false);
    this.verificacionAccion = null;
    this.idSolicitudEnCurso.set(reporte.id);
    operacion.pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.idSolicitudEnCurso.set(null))
    ).subscribe({
      next: () => {
        this.cerrarConfirmacion();
        this.verificacionAccion = { id: reporte.id, decision };
        this.cargarReportes();
      },
      error: error => {
        this.cerrarConfirmacion();
        this.manejarErrorAccion(error, decision);
      }
    });
  }

  cancelarDecision(): void {
    if (this.idSolicitudEnCurso() !== null) return;
    this.cerrarConfirmacion();
  }

  private solicitarConfirmacion(
    reporte: SolicitudReporteResponse,
    decision: 'mantener' | 'eliminar'
  ): void {
    if (this.idSolicitudEnCurso() !== null) return;
    this.reporteEnConfirmacion.set(reporte);
    this.decisionEnConfirmacion.set(decision);
  }

  private cerrarConfirmacion(): void {
    this.reporteEnConfirmacion.set(null);
    this.decisionEnConfirmacion.set(null);
  }

  private manejarErrorCarga(error: unknown): void {
    const noAutorizado = error instanceof HttpErrorResponse
      && (error.status === 401 || error.status === 403);
    this.errorCarga.set(noAutorizado ? this.mensajes.LOAD_ACCESS_ERROR : this.mensajes.LOAD_ERROR);
  }

  private resolverVerificacionAccion(reportes: SolicitudReporteResponse[] | null): void {
    const verificacion = this.verificacionAccion;
    if (!verificacion) return;
    this.verificacionAccion = null;

    const siguePendiente = reportes?.some(
      item => item.id === verificacion.id && item.estado === 'PENDIENTE'
    ) ?? false;

    if (siguePendiente) {
      this.mostrarMensaje(this.mensajes.FEEDBACK.PERSISTENCE_ERROR, true);
      return;
    }

    this.mostrarMensaje(
      verificacion.decision === 'mantener'
        ? this.mensajes.FEEDBACK.KEEP_SUCCESS
        : this.mensajes.FEEDBACK.DELETE_SUCCESS,
      false
    );
  }

  private manejarErrorAccion(error: unknown, decision: 'mantener' | 'eliminar'): void {
    const status = error instanceof HttpErrorResponse ? error.status : 0;
    if (status === 401 || status === 403) {
      this.mostrarMensaje(this.mensajes.ACTION_ACCESS_ERROR, true);
      return;
    }
    if (status === 404) {
      this.mostrarMensaje(this.mensajes.ACTION_NOT_FOUND_ERROR, true);
      this.cargarReportes();
      return;
    }
    if (status === 400) {
      this.mostrarMensaje(this.mensajes.ACTION_ALREADY_PROCESSED_ERROR, true);
      this.cargarReportes();
      return;
    }
    this.mostrarMensaje(
      decision === 'mantener'
        ? this.mensajes.FEEDBACK.KEEP_ERROR
        : this.mensajes.FEEDBACK.DELETE_ERROR,
      true
    );
  }

  private mostrarMensaje(mensaje: string, esError: boolean): void {
    this.mensajeAccion.set(mensaje);
    this.errorAccion.set(esError);
  }
}
