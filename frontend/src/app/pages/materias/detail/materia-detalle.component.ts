import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { timeout } from 'rxjs';
import { APP_CONFIG } from '../../../config/app-config';
import { MATERIAL_BATCH_SIZE } from '../../../config/progressive-rendering';
import { LoadingState } from '../../../components/loading-state/loading-state';
import {
  ChangeDetectorRef,
  DestroyRef,
  Component,
  OnInit,
  inject
} from '@angular/core';

import {
  ActivatedRoute
} from '@angular/router';

import {
  Location
} from '@angular/common';

import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';

import {
  Materia
} from '../../../models/materia';

import {
  CalificacionMateriaPromedioResponse,
  CalificacionMateriaResponse,
  PredominioMateria,
  RegistrarCalificacionMateriaRequest
} from '../../../models/calificacion-materia.model';

import {
  MateriasService
} from '../../../services/materias.service';

import {
  CalificacionesMateriaService
} from '../../../services/calificaciones-materia.service';

import { AuthService } from '../../../services/auth.service';
import { LanguageService } from '../../../services/language.service';
import { MESSAGES } from '../../../strings/materias/materias.messages';
import { MESSAGES_EN } from '../../../strings/materias/materias-ingles.messages';
import { NombreMateriaPipe } from '../../../pipes/nombre-materia.pipe';

import {
  compararGestiones,
  esGestionFutura,
  formatearGestion,
  normalizarGestion,
  obtenerGestionActual
} from '../../../utils/gestion.utils';

import {
  codificarId,
  decodificarId
} from '../../../utils/url-id.utils';

import {
  CalificacionGraficosComponent
} from './components/calificacion-graficos/calificacion-graficos.component';

import {
  FiltroGestionesComponent,
  FiltroGestionesResultado
} from './components/filtro-gestiones/filtro-gestiones.component';

import {
  HistorialCalificacionesComponent
} from './components/historial-calificaciones/historial-calificaciones.component';

import {
  SeccionesDetalleComponent,
  SeccionDetalleMateria
} from './components/secciones-detalle/secciones-detalle.component';

import {
  DocentesComponent
} from './components/docentes/docentes.component';

import { 
  AyudantesComponent 
} from './components/ayudantes/ayudantes.component';

import {
  MaterialesComponent
} from './components/materiales/materiales.component';

type MateriaDetailMessageKey = keyof typeof MESSAGES;

@Component({
  selector: 'app-materia-detalle',
  imports: [
    LoadingState,
    ReactiveFormsModule,
    NombreMateriaPipe,
    CalificacionGraficosComponent,
    FiltroGestionesComponent,
    HistorialCalificacionesComponent,
    SeccionesDetalleComponent,
    DocentesComponent,
    AyudantesComponent,
    MaterialesComponent,
  ],
  templateUrl: './materia-detalle.component.html',
  styleUrl: './materia-detalle.component.css'
})
export class MateriaDetalleComponent implements OnInit {
  readonly initialMaterialBatchSize = MATERIAL_BATCH_SIZE;
  private readonly destroyRef = inject(DestroyRef);

  private readonly languageService = inject(LanguageService);
  private readonly authService = inject(AuthService);

  get mensajes() {
    return this.languageService.getMessages(MESSAGES, MESSAGES_EN);
  }

  readonly formatearGestion = formatearGestion;
  seccionActiva: SeccionDetalleMateria = 'resumen';

  materia: Materia | null = null;

  calificacionExistente:
    CalificacionMateriaResponse | null = null;

  promediosMateria:
    CalificacionMateriaPromedioResponse | null = null;

  promediosMostrados:
    CalificacionMateriaPromedioResponse | null = null;

  gestiones: string[] = [];

  gestionActual = obtenerGestionActual();
  gestionAnterior: string | null = null;

  private contextoFiltro:
    FiltroGestionesResultado['contexto'] | null = null;

  get contextoPromedios(): string {
    if (!this.contextoFiltro) {
      return this.mensajes.CALIFICATION_SUMMARY_GENERAL_CONTEXT;
    }

    if (this.contextoFiltro.tipo === 'gestion') {
      return `${this.mensajes.CALIFICATION_FILTER_MANAGEMENT_CONTEXT} ${formatearGestion(this.contextoFiltro.gestion)}`;
    }

    return `${this.mensajes.CALIFICATION_FILTER_RANGE_CONTEXT} ${formatearGestion(this.contextoFiltro.desde)} ${this.mensajes.CALIFICATION_FILTER_RANGE_SEPARATOR} ${formatearGestion(this.contextoFiltro.hasta)}`;
  }

  filtroGestionesActivo =
    false;

  cargando = true;
  cargandoPromedios = false;
  cargandoGestiones = false;
  enviandoCalificacion = false;
  verificandoCalificacion = false;

  yaCalifico = false;

  error: MateriaDetailMessageKey | '' = '';
  errorCalificacion: MateriaDetailMessageKey | '' = '';
  errorEstadoCalificacion: MateriaDetailMessageKey | '' = '';
  errorPromedios: MateriaDetailMessageKey | '' = '';
  errorGestiones: MateriaDetailMessageKey | '' = '';

  mostrarFormularioCalificacion = false;
  mostrarConfirmacion = false;
  mostrarConfirmacionEliminacion = false;
  modoEdicion = false;
  eliminandoCalificacion = false;

  formularioCalificacion: FormGroup;

  private get idEstudianteActual(): number {
    return this.authService.obtenerUsuario()?.id ?? 0;
  }

  constructor(
    private readonly route: ActivatedRoute,
    private readonly location: Location,
    private readonly materiasService: MateriasService,
    private readonly calificacionesMateriaService:
      CalificacionesMateriaService,
    private readonly formBuilder: FormBuilder,
    private readonly changeDetectorRef:
      ChangeDetectorRef
  ) {

    this.formularioCalificacion =
      this.formBuilder.group({

        dificultad: [
          5,
          [
            Validators.required,
            Validators.min(1),
            Validators.max(10)
          ]
        ],

        carga: [
          5,
          [
            Validators.required,
            Validators.min(1),
            Validators.max(10)
          ]
        ],

        conocimientoPrevio: [
          5,
          [
            Validators.required,
            Validators.min(1),
            Validators.max(10)
          ]
        ],

        prerequisitos: [
          '',
          [
            Validators.required
          ]
        ],

        predominio: [
          'Practico',
          [
            Validators.required
          ]
        ],

        gestion: [
          '',
          [
            Validators.required,
            Validators.pattern(/^\d{4}-(1|2|I|II)$/)
          ]
        ]

      });
  }

  ngOnInit(): void {

    const materiaId =
      this.obtenerMateriaId();

    if (!materiaId) {

      this.error = 'CALIFICATION_INVALID_SUBJECT_ID';

      this.cargando =
        false;

      return;
    }

    this.cargarMateria(
      materiaId
    );
  }

  aplicarFiltroGestiones(
    resultado: FiltroGestionesResultado
  ): void {

    this.promediosMostrados =
      resultado.promedios;

    this.contextoFiltro = resultado.contexto;

    this.filtroGestionesActivo =
      true;

    this.changeDetectorRef
      .markForCheck();
  }


  seleccionarSeccion(
    seccion: SeccionDetalleMateria
  ): void {
     console.log('Pestaña seleccionada:', seccion);
    this.seccionActiva =
      seccion;
  }
  abrirFormularioCalificacion(): void {

    if (this.verificandoCalificacion) {
      return;
    }

    this.modoEdicion =
      false;

    this.gestionActual =
      obtenerGestionActual();

    this.formularioCalificacion
      .patchValue({
        gestion:
          this.gestionActual
      });

    this.mostrarFormularioCalificacion =
      true;

    this.mostrarConfirmacion =
      false;

    this.mostrarConfirmacionEliminacion =
      false;

    this.errorCalificacion =
      '';
  }

  abrirEdicionCalificacion(): void {

    if (
      !this.calificacionExistente ||
      this.enviandoCalificacion ||
      this.eliminandoCalificacion
    ) {
      return;
    }

    this.formularioCalificacion
      .patchValue({

        dificultad:
          this.calificacionExistente.dificultad,

        carga:
          this.calificacionExistente.carga,

        conocimientoPrevio:
          this.calificacionExistente.conocimientoPrevio,

        prerequisitos:
          this.calificacionExistente.prerequisitosText,

        predominio:
          this.calificacionExistente.predominio,

        gestion:
          this.calificacionExistente.gestion
      });

    this.modoEdicion =
      true;

    this.mostrarConfirmacion =
      false;

    this.mostrarConfirmacionEliminacion =
      false;

    this.errorCalificacion =
      '';

    this.changeDetectorRef
      .markForCheck();
  }

  cancelarEdicionCalificacion(): void {

    this.modoEdicion =
      false;

    this.mostrarConfirmacion =
      false;

    this.errorCalificacion =
      '';

    this.changeDetectorRef
      .markForCheck();
  }

  cerrarFormularioCalificacion(): void {

    if (
      this.enviandoCalificacion ||
      this.eliminandoCalificacion
    ) {
      return;
    }

    this.mostrarFormularioCalificacion =
      false;

    this.mostrarConfirmacion =
      false;

    this.mostrarConfirmacionEliminacion =
      false;

    this.modoEdicion =
      false;

    this.errorCalificacion =
      '';
  }

  abrirConfirmacion(): void {

    if (
      (
        this.yaCalifico &&
        !this.modoEdicion
      ) ||
      this.formularioCalificacion.invalid
    ) {

      this.formularioCalificacion
        .markAllAsTouched();

      return;
    }

    this.errorCalificacion =
      '';

    this.mostrarConfirmacion =
      true;
  }

  cancelarConfirmacion(): void {

    this.mostrarConfirmacion =
      false;
  }

  abrirConfirmacionEliminacion(): void {

    if (
      !this.calificacionExistente ||
      this.enviandoCalificacion ||
      this.eliminandoCalificacion
    ) {
      return;
    }

    this.errorCalificacion =
      '';

    this.mostrarConfirmacionEliminacion =
      true;

    this.changeDetectorRef
      .markForCheck();
  }

  cancelarConfirmacionEliminacion(): void {

    if (this.eliminandoCalificacion) {
      return;
    }

    this.mostrarConfirmacionEliminacion =
      false;

    this.changeDetectorRef
      .markForCheck();
  }


  confirmarCalificacion(): void {

    const materiaId =
      this.obtenerMateriaId();

    if (
      !materiaId ||
      this.formularioCalificacion.invalid ||
      this.enviandoCalificacion ||
      (
        this.yaCalifico &&
        !this.modoEdicion
      )
    ) {
      return;
    }

    const valores =
      this.formularioCalificacion
        .getRawValue();

    const prerequisitos =
      this.convertirPrerequisitos(
        valores.prerequisitos
      );

    if (
      prerequisitos.length === 0
    ) {

      this.errorCalificacion =
        'CALIFICATION_PREREQUISITES_REQUIRED';

      return;
    }

    const calificacion:
      RegistrarCalificacionMateriaRequest = {

        idMateria:
          materiaId,

        idEstudiante:
          this.idEstudianteActual,

        dificultad:
          Number(
            valores.dificultad
          ),

        carga:
          Number(
            valores.carga
          ),

        conocimientoPrevio:
          Number(
            valores.conocimientoPrevio
          ),

        prerequisitos,

        predominio:
          valores.predominio as PredominioMateria,

        gestion:
          normalizarGestion(
            valores.gestion
          )
      };

    const esEdicion =
      this.modoEdicion;

    this.enviandoCalificacion =
      true;

    this.errorCalificacion =
      '';

    const operacion =
      esEdicion
        ? this.calificacionesMateriaService
            .actualizarCalificacion(
              this.idEstudianteActual,
              materiaId,
              calificacion
            )
        : this.calificacionesMateriaService
            .registrarCalificacion(
              calificacion
            );

    operacion
      .pipe(timeout(APP_CONFIG.TIMEOUTS.API_REQUEST), takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: (respuesta) => {

          this.enviandoCalificacion =
            false;

          this.mostrarConfirmacion =
            false;

          this.mostrarConfirmacionEliminacion =
            false;

          this.yaCalifico =
            true;

          this.calificacionExistente =
            respuesta;

          this.modoEdicion =
            false;

          this.mostrarFormularioCalificacion =
            esEdicion;

          this.filtroGestionesActivo =
            false;

          this.contextoFiltro = null;

          this.cargarPromediosMateria(
            materiaId
          );

          this.cargarGestiones();

          this.changeDetectorRef
            .markForCheck();
        },

        error: (error) => {

          this.enviandoCalificacion =
            false;

          if (
            error.status === 400
          ) {

            this.errorCalificacion =
              'CALIFICATION_INVALID_DATA';

          } else if (
            error.status === 404
          ) {

            this.errorCalificacion =
              'CALIFICATION_SUBJECT_UNAVAILABLE';

          } else {

            this.errorCalificacion =
              esEdicion
                ? 'CALIFICATION_UPDATE_ERROR'
                : 'CALIFICATION_REGISTER_ERROR';
          }

          this.changeDetectorRef
            .markForCheck();
        }

      });
  }

  confirmarEliminacionCalificacion(): void {

    const materiaId =
      this.obtenerMateriaId();

    if (
      !materiaId ||
      !this.calificacionExistente ||
      this.enviandoCalificacion ||
      this.eliminandoCalificacion
    ) {
      return;
    }

    this.eliminandoCalificacion =
      true;

    this.errorCalificacion =
      '';

    this.calificacionesMateriaService
      .eliminarCalificacion(
        this.idEstudianteActual,
        materiaId
      )
      .pipe(timeout(APP_CONFIG.TIMEOUTS.API_REQUEST), takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: () => {

          this.eliminandoCalificacion =
            false;

          this.mostrarConfirmacionEliminacion =
            false;

          this.mostrarConfirmacion =
            false;

          this.mostrarFormularioCalificacion =
            false;

          this.modoEdicion =
            false;

          this.yaCalifico =
            false;

          this.calificacionExistente =
            null;

          this.filtroGestionesActivo =
            false;

          this.contextoFiltro = null;

          this.cargarPromediosMateria(
            materiaId
          );

          this.cargarGestiones();

          this.changeDetectorRef
            .markForCheck();
        },

        error: (error) => {

          this.eliminandoCalificacion =
            false;

          if (
            error.status === 404
          ) {

            this.errorCalificacion =
              'CALIFICATION_DELETE_NOT_FOUND';

          } else {

            this.errorCalificacion =
              'CALIFICATION_DELETE_ERROR';
          }

          this.changeDetectorRef
            .markForCheck();
        }

      });
  }

  obtenerPrerequisitosParaMostrar(): string {

    const valor =
      this.formularioCalificacion
        .get('prerequisitos')
        ?.value;

    return this.convertirPrerequisitos(
      valor
    ).join(', ');
  }

  obtenerPredominioParaMostrar(
    predominio: PredominioMateria
  ): string {

    return predominio === 'Practico'
      ? this.mensajes.CALIFICATION_PRACTICAL_LABEL
      : this.mensajes.CALIFICATION_THEORETICAL_LABEL;
  }

  obtenerPromedioFormateado(
    promedio: number
  ): string {

    return promedio.toFixed(1);
  }

  private convertirPrerequisitos(
    valor: string
  ): string[] {

    if (!valor) {
      return [];
    }

    return valor
      .split(',')
      .map(
        (prerequisito) =>
          prerequisito.trim()
      )
      .filter(
        (prerequisito) =>
          prerequisito.length > 0
      );
  }

  private obtenerMateriaId():
    number | null {

    const valor =
      this.route
        .snapshot
        .paramMap
        .get('materiaId');

    const materiaId =
      decodificarId(valor);

    if (materiaId === null) {
      return null;
    }

    const codificado =
      codificarId(materiaId);

    if (valor && valor !== codificado) {
      this.location.replaceState(
        `/materias/${codificado}`
      );
    }

    return materiaId;
  }

  private cargarMateria(
    materiaId: number
  ): void {

    this.materiasService
      .obtenerMateriaPorId(
        materiaId
      )
      .pipe(timeout(APP_CONFIG.TIMEOUTS.API_REQUEST), takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: (materia) => {

          if (!materia) {

            this.error =
              'CALIFICATION_SUBJECT_NOT_FOUND';

            this.cargando =
              false;

            this.changeDetectorRef
              .markForCheck();

            return;
          }

          this.materia =
            materia;

          this.cargando =
            false;

          this.verificarCalificacionExistente(
            materiaId
          );

          this.cargarPromediosMateria(
            materiaId
          );

          this.cargarGestiones();

          this.changeDetectorRef
            .markForCheck();
        },

        error: () => {

          this.error =
            'CALIFICATION_SUBJECT_LOAD_ERROR';

          this.cargando =
            false;

          this.changeDetectorRef
            .markForCheck();
        }

      });
  }

  private verificarCalificacionExistente(
    materiaId: number
  ): void {

    this.verificandoCalificacion =
      true;

    this.errorEstadoCalificacion =
      '';

    this.calificacionesMateriaService
      .obtenerCalificacionPorEstudiante(
        this.idEstudianteActual,
        materiaId
      )
      .pipe(timeout(APP_CONFIG.TIMEOUTS.API_REQUEST), takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: (calificacion) => {

          this.calificacionExistente =
            calificacion;

          this.yaCalifico =
            calificacion !== null;

          this.verificandoCalificacion =
            false;

          this.changeDetectorRef
            .markForCheck();
        },

        error: () => {

          this.verificandoCalificacion =
            false;

          /*
           * Ante un error de verificación no se permite
           * registrar una nueva calificación para evitar
           * posibles duplicados.
           */
          this.yaCalifico =
            true;

          this.calificacionExistente =
            null;

          this.errorEstadoCalificacion =
            'CALIFICATION_STATUS_ERROR';

          this.changeDetectorRef
            .markForCheck();
        }

      });
  }

  private cargarPromediosMateria(
    materiaId: number
  ): void {

    this.cargandoPromedios =
      true;

    this.errorPromedios =
      '';

    this.calificacionesMateriaService
      .obtenerPromediosPorMateria(
        materiaId
      )
      .pipe(timeout(APP_CONFIG.TIMEOUTS.API_REQUEST), takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: (promedios) => {

          this.promediosMateria =
            promedios;

          if (
            !this.filtroGestionesActivo
          ) {

            this.promediosMostrados =
              promedios;
          }

          this.cargandoPromedios =
            false;

          this.changeDetectorRef
            .markForCheck();
        },

        error: (error) => {

          this.cargandoPromedios =
            false;

          if (
            error.status === 404
          ) {

            this.promediosMateria =
              null;

            if (
              !this.filtroGestionesActivo
            ) {

              this.promediosMostrados =
                null;
            }

          } else {

            this.errorPromedios =
              'CALIFICATION_SUMMARY_LOAD_ERROR';
          }

          this.changeDetectorRef
            .markForCheck();
        }

      });
  }

  private cargarGestiones(): void {

    this.cargandoGestiones =
      true;

    this.errorGestiones =
      '';

    this.calificacionesMateriaService
      .obtenerGestiones()
      .pipe(timeout(APP_CONFIG.TIMEOUTS.API_REQUEST), takeUntilDestroyed(this.destroyRef))
      .subscribe({

        next: (gestiones) => {

          this.gestiones =
            [...gestiones]
              .filter(
                (gestion) =>
                  !esGestionFutura(gestion)
              )
              .sort(
                compararGestiones
              );

          this.actualizarGestionesReferencia();

          this.cargandoGestiones =
            false;

          this.changeDetectorRef
            .markForCheck();
        },

        error: () => {

          this.cargandoGestiones =
            false;

          this.gestiones =
            [];

          this.gestionAnterior =
            null;

          this.errorGestiones =
            'CALIFICATION_MANAGEMENTS_LOAD_ERROR';

          this.changeDetectorRef
            .markForCheck();
        }

      });
  }

  private actualizarGestionesReferencia(): void {

    if (
      this.gestiones.length === 0
    ) {

      this.gestionAnterior =
        null;

      return;
    }

    this.gestionAnterior =
      this.gestiones.length > 1
        ? this.gestiones[
            this.gestiones.length - 2
          ]
        : null;
  }
}
