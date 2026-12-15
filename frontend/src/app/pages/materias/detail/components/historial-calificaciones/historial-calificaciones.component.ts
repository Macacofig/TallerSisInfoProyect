import { LoadingState } from '../../../../../components/loading-state/loading-state';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription, timeout } from 'rxjs';
import { APP_CONFIG } from '../../../../../config/app-config';
import {
  ChangeDetectorRef,
  DestroyRef,
  Component,
  Input,
  OnChanges,
  SimpleChanges,
  inject
} from '@angular/core';

import {
  catchError,
  forkJoin,
  map,
  of
} from 'rxjs';

import {
  CalificacionMateriaPromedioResponse
} from '../../../../../models/calificacion-materia.model';

import {
  CalificacionesMateriaService
} from '../../../../../services/calificaciones-materia.service';

import { LanguageService } from '../../../../../services/language.service';
import { MESSAGES } from '../../../../../strings/materias/materias.messages';
import { MESSAGES_EN } from '../../../../../strings/materias/materias-ingles.messages';
import { formatearGestion } from '../../../../../utils/gestion.utils';

type MetricaHistorial =
  'dificultad' |
  'carga' |
  'conocimiento';

interface HistorialGestion {
  gestion: string;
  dificultad: number;
  carga: number;
  conocimiento: number;
}

type HistorialMessageKey = keyof typeof MESSAGES;

@Component({
  selector: 'app-historial-calificaciones',
  standalone: true,
  imports: [LoadingState],
  templateUrl: './historial-calificaciones.component.html',
  styleUrl: './historial-calificaciones.component.css'
})
export class HistorialCalificacionesComponent
  implements OnChanges {

  private readonly destroyRef = inject(DestroyRef);
  private consulta?: Subscription;

  private readonly languageService = inject(LanguageService);

  get mensajes() {
    return this.languageService.getMessages(MESSAGES, MESSAGES_EN);
  }

  readonly formatearGestion = formatearGestion;

  @Input()
  gestiones: string[] = [];

  readonly anchoGrafico = 1000;
  readonly altoGrafico = 280;

  readonly margenIzquierdo = 55;
  readonly margenDerecho = 25;
  readonly margenSuperior = 20;
  readonly margenInferior = 45;

  readonly niveles = [
    0,
    2,
    4,
    6,
    8,
    10
  ];

  datos: HistorialGestion[] = [];

  cargando = false;
  error: HistorialMessageKey | '' = '';

  constructor(
    private readonly calificacionesMateriaService:
      CalificacionesMateriaService,
    private readonly changeDetectorRef:
      ChangeDetectorRef
  ) {}

  ngOnChanges(
    changes: SimpleChanges
  ): void {

    if (
      changes['gestiones'] &&
      this.gestiones.length > 0
    ) {

      this.cargarHistorial();
    }
  }

  obtenerPuntos(
    metrica: MetricaHistorial
  ): string {

    return this.datos
      .map(
        (dato, indice) =>
          `${this.obtenerX(indice)},${this.obtenerY(
            this.obtenerValor(
              dato,
              metrica
            )
          )}`
      )
      .join(' ');
  }

  obtenerX(
    indice: number
  ): number {

    if (
      this.datos.length <= 1
    ) {

      return this.anchoGrafico / 2;
    }

    const anchoDisponible =
      this.anchoGrafico -
      this.margenIzquierdo -
      this.margenDerecho;

    return (
      this.margenIzquierdo +
      (
        anchoDisponible /
        (this.datos.length - 1)
      ) *
      indice
    );
  }

  obtenerY(
    valor: number
  ): number {

    const altoDisponible =
      this.altoGrafico -
      this.margenSuperior -
      this.margenInferior;

    return (
      this.margenSuperior +
      altoDisponible -
      (
        valor / 10
      ) *
      altoDisponible
    );
  }

  obtenerValor(
    dato: HistorialGestion,
    metrica: MetricaHistorial
  ): number {

    switch (metrica) {

      case 'dificultad':
        return dato.dificultad;

      case 'carga':
        return dato.carga;

      default:
        return dato.conocimiento;
    }
  }

  obtenerPromedioFormateado(
    promedio: number
  ): string {

    return promedio.toFixed(1);
  }

  private cargarHistorial(): void {
    this.consulta?.unsubscribe();

    this.cargando =
      true;

    this.error =
      '';

    this.datos =
      [];

    const consultas =
      this.gestiones.map(
        (gestion) =>
          this.calificacionesMateriaService
            .obtenerPromediosPorGestion(
              gestion
            )
            .pipe(
              timeout(APP_CONFIG.TIMEOUTS.API_REQUEST),

              map(
                (
                  promedios:
                    CalificacionMateriaPromedioResponse
                ) => ({
                  gestion,
                  promedios
                })
              ),

              catchError(
                () =>
                  of({
                    gestion,
                    promedios: null
                  })
              )

            )
      );

    this.consulta = forkJoin(
      consultas
    )
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: (resultados) => {
          if (resultados.every(resultado => resultado.promedios === null)) {
            this.error = 'CALIFICATION_HISTORY_LOAD_ERROR';
          }

          this.datos =
            resultados
              .filter(
                (
                  resultado
                ): resultado is {
                  gestion: string;
                  promedios:
                    CalificacionMateriaPromedioResponse;
                } =>
                  resultado.promedios !== null
              )
              .map(
                (resultado) => ({

                  gestion:
                    resultado.gestion,

                  dificultad:
                    resultado.promedios
                      .dificultadPromedio,

                  carga:
                    resultado.promedios
                      .cargaPromedio,

                  conocimiento:
                    resultado.promedios
                      .conocimientoPrevioPromedio

                })
              );

          this.cargando =
            false;

          this.changeDetectorRef
            .markForCheck();
        },

        error: () => {

          this.cargando =
            false;

          this.error = 'CALIFICATION_HISTORY_LOAD_ERROR';

          this.changeDetectorRef
            .markForCheck();
        }

      });
  }
}
