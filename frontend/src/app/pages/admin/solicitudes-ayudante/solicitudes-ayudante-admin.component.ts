import { LoadingState } from '../../../components/loading-state/loading-state';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { SolicitudAyudanteResponse } from '../../../models/ayudante-materia.model';
import { ConfirmationDialogComponent } from '../../../shared/confirmation-dialog/confirmation-dialog.component';
import { AyudantesService } from '../../../services/ayudantes.service';
import { LanguageService } from '../../../services/language.service';
import { SOLICITUDES_AYUDANTE_MESSAGES } from '../../../strings/admin/solicitudes-ayudante/solicitudes-ayudante.messages';
import { SOLICITUDES_AYUDANTE_MESSAGES_EN } from '../../../strings/admin/solicitudes-ayudante/solicitudes-ayudante-ingles.messages';

@Component({
  selector: 'app-solicitudes-ayudante-admin',
  standalone: true,
  imports: [LoadingState, ConfirmationDialogComponent],
  templateUrl: './solicitudes-ayudante-admin.component.html',
  styleUrl: './solicitudes-ayudante-admin.component.css',
})
export class SolicitudesAyudanteAdminComponent {
  private readonly ayudantesService = inject(AyudantesService);
  private readonly languageService = inject(LanguageService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly cdr = inject(ChangeDetectorRef);

  solicitudes: SolicitudAyudanteResponse[] = [];
  cargando = false;
  idEnProceso: number | null = null;
  errorCarga = '';
  mensajeAccion = '';
  errorAccion = false;
  confirmacionPendiente: {
    solicitud: SolicitudAyudanteResponse;
    decision: 'aprobar' | 'rechazar';
  } | null = null;

  get mensajes() {
    return this.languageService.getMessages(
      SOLICITUDES_AYUDANTE_MESSAGES,
      SOLICITUDES_AYUDANTE_MESSAGES_EN
    );
  }

  constructor() {
    this.cargarSolicitudes();
  }

  private cargarSolicitudes(): void {
    if (this.cargando || this.idEnProceso !== null) return;
    this.cargando = true;
    this.errorCarga = '';
    this.ayudantesService.obtenerSolicitudesAyudantePendientes()
      .pipe(
        finalize(() => {
          this.cargando = false;
          this.cdr.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: solicitudes => this.solicitudes = solicitudes,
        error: error => this.errorCarga = this.mensajeError(error, true),
      });
  }

  decidir(solicitud: SolicitudAyudanteResponse, decision: 'aprobar' | 'rechazar'): void {
    if (!this.puedeDecidir(solicitud) || this.confirmacionPendiente) return;
    this.confirmacionPendiente = { solicitud, decision };
  }

  confirmarDecision(): void {
    const confirmacion = this.confirmacionPendiente;
    if (!confirmacion || !this.puedeDecidir(confirmacion.solicitud)) return;
    this.confirmacionPendiente = null;

    const { solicitud, decision } = confirmacion;
    this.idEnProceso = solicitud.id;
    this.mensajeAccion = '';
    this.errorAccion = false;
    const accion$ = decision === 'aprobar'
      ? this.ayudantesService.aprobarSolicitudAyudante(solicitud.id)
      : this.ayudantesService.rechazarSolicitudAyudante(solicitud.id);

    accion$
      .pipe(
        finalize(() => {
          this.idEnProceso = null;
          this.cdr.markForCheck();
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe({
        next: () => {
          this.idEnProceso = null;
          this.mensajeAccion = decision === 'aprobar'
            ? this.mensajes.APPROVED
            : this.mensajes.REJECTED;
          this.errorAccion = false;
          this.cargarSolicitudes();
        },
        error: error => {
          this.mensajeAccion = this.mensajeError(error, false);
          this.errorAccion = true;
        },
      });
  }

  cancelarDecision(): void {
    this.confirmacionPendiente = null;
  }

  get mensajeConfirmacion(): string {
    const confirmacion = this.confirmacionPendiente;
    if (!confirmacion) return '';

    const plantilla = confirmacion.decision === 'aprobar'
      ? this.mensajes.CONFIRM_APPROVE
      : this.mensajes.CONFIRM_REJECT;
    return plantilla.replace('{name}', confirmacion.solicitud.nombreEstudiante);
  }

  get etiquetaConfirmar(): string {
    return this.confirmacionPendiente?.decision === 'rechazar'
      ? this.mensajes.REJECT
      : this.mensajes.APPROVE;
  }

  get varianteConfirmacion(): 'primary' | 'danger' {
    return this.confirmacionPendiente?.decision === 'rechazar' ? 'danger' : 'primary';
  }

  puedeDecidir(solicitud: SolicitudAyudanteResponse): boolean {
    return this.idEnProceso === null && !this.cargando && solicitud.estado === 'PENDIENTE';
  }

  estadoTexto(estado: string): string {
    if (estado === 'PENDIENTE') return this.mensajes.ESTADOS.PENDIENTE;
    if (estado === 'APROBADA') return this.mensajes.ESTADOS.APROBADA;
    if (estado === 'RECHAZADA') return this.mensajes.ESTADOS.RECHAZADA;
    return estado;
  }

  private mensajeError(error: unknown, esCarga: boolean): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) return this.mensajes.UNAUTHORIZED;
      if (error.status === 403) return this.mensajes.FORBIDDEN;
    }
    return esCarga
      ? this.mensajes.LOAD_ERROR
      : this.mensajes.ACTION_ERROR;
  }
}
