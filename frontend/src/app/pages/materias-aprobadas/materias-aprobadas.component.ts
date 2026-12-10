import { ChangeDetectionStrategy, Component, computed, effect, HostListener, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { concatMap, forkJoin, from, switchMap, toArray } from 'rxjs';
import { MateriaTree } from '../../data/materias-tree.data';
import { AuthService } from '../../services/auth.service';
import { LanguageService } from '../../services/language.service';
import { MateriasTreeService } from '../../services/materias-tree.service';
import { MATERIAS_APROBADAS_MESSAGES } from '../../strings/materias-aprobadas/materias-aprobadas.messages';
import { MATERIAS_APROBADAS_MESSAGES_EN } from '../../strings/materias-aprobadas/materias-aprobadas-ingles.messages';

type EstadoVista = 'cargando' | 'listo' | 'error' | 'sesion';
interface ResultadoMaterias {
  clave: string;
  estado: EstadoVista;
  materias: MateriaTree[];
  carrera: string;
}

interface AvisoPrerrequisitos {
  tipo: 'faltan' | 'dependen';
  materias: Array<Pick<MateriaTree, 'sigla' | 'nombre'>>;
}

@Component({
  selector: 'app-materias-aprobadas',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './materias-aprobadas.component.html',
  styleUrl: './materias-aprobadas.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MateriasAprobadasComponent {
  private readonly materiasService = inject(MateriasTreeService);
  private readonly auth = inject(AuthService);
  private readonly language = inject(LanguageService);
  readonly usuario = this.auth.obtenerUsuarioSignal();
  private readonly claveSesion = computed(() => {
    const usuario = this.usuario();
    return usuario ? `${usuario.id}:${usuario.accessToken ?? ''}` : '';
  });
  private readonly reintentos = signal(0);
  private readonly resultado = signal<ResultadoMaterias>({
    clave: '',
    estado: 'sesion',
    materias: [],
    carrera: ''
  });
  private readonly materiasAprobadasGuardadas = signal<ReadonlySet<string>>(new Set());
  readonly materiasCursadas = signal<ReadonlySet<string>>(new Set());
  readonly guardando = signal(false);
  readonly errorGuardado = signal(false);
  private readonly detalleErrorGuardado = signal<string | null>(null);
  readonly avisoPrerrequisitos = signal<AvisoPrerrequisitos | null>(null);
  readonly busqueda = signal('');
  readonly semestreSeleccionado = signal<number | null>(null);
  readonly soloDisponibles = signal(false);
  readonly pagina = signal(1);
  private readonly tamanoPagina = 7;

  readonly vista = computed<ResultadoMaterias>(() => {
    const clave = this.claveSesion();
    return this.resultado().clave === clave
      ? this.resultado()
      : { clave, estado: clave ? 'cargando' : 'sesion', materias: [], carrera: '' };
  });
  readonly cantidadCursada = computed(() => this.materiasCompletadas().length);
  readonly materiasPorCursar = computed(() =>
    this.vista().materias
      .filter(materia => !this.materiasCursadas().has(materia.sigla))
      .sort((a, b) => a.semestreReferencia - b.semestreReferencia || a.sigla.localeCompare(b.sigla, 'es'))
  );
  readonly semestresDisponibles = computed(() =>
    Array.from(new Set(this.materiasPorCursar().map(materia => materia.semestreReferencia))).sort((a, b) => a - b)
  );
  readonly materiasPendientesFiltradas = computed(() => {
    const consulta = this.normalizarTexto(this.busqueda());
    const semestre = this.semestreSeleccionado();
    return this.materiasPorCursar().filter(materia => {
      const coincideTexto = !consulta
        || this.normalizarTexto(`${materia.nombre} ${materia.sigla}`).includes(consulta);
      const coincideSemestre = semestre === null || materia.semestreReferencia === semestre;
      const disponibles = !this.soloDisponibles() || this.prerrequisitosPendientes(materia).length === 0;
      return coincideTexto && coincideSemestre && disponibles;
    });
  });
  readonly totalPaginas = computed(() =>
    Math.max(1, Math.ceil(this.materiasPendientesFiltradas().length / this.tamanoPagina))
  );
  readonly paginaActual = computed(() => Math.min(this.pagina(), this.totalPaginas()));
  readonly materiasPagina = computed(() => {
    const inicio = (this.paginaActual() - 1) * this.tamanoPagina;
    return this.materiasPendientesFiltradas().slice(inicio, inicio + this.tamanoPagina);
  });
  readonly hayFiltros = computed(() =>
    this.busqueda().length > 0 || this.semestreSeleccionado() !== null || this.soloDisponibles()
  );
  readonly materiasCompletadas = computed(() =>
    this.vista().materias.filter(materia => this.materiasCursadas().has(materia.sigla))
  );
  readonly hayCambios = computed(() => {
    const actuales = this.materiasCursadas();
    const guardadas = this.materiasAprobadasGuardadas();
    return actuales.size !== guardadas.size || Array.from(actuales).some(codigo => !guardadas.has(codigo));
  });
  readonly puedeGuardar = computed(() =>
    this.vista().estado === 'listo' && this.hayCambios() && !this.guardando()
  );

  get mensajes() {
    return this.language.getMessages(MATERIAS_APROBADAS_MESSAGES, MATERIAS_APROBADAS_MESSAGES_EN);
  }

  get mensajeEstadoGuardado(): string {
    if (this.guardando()) {
      return this.mensajes.SAVE_SAVING;
    }
    if (this.errorGuardado()) {
      return this.detalleErrorGuardado() ?? this.mensajes.SAVE_ERROR;
    }
    return this.hayCambios() ? this.mensajes.SAVE_UNSAVED : this.mensajes.SAVE_SAVED;
  }

  constructor() {
    effect(onCleanup => {
      const clave = this.claveSesion();
      this.reintentos();
      untracked(() => {
        this.resultado.set({
          clave,
          estado: 'cargando',
          materias: [],
          carrera: ''
        });
        this.materiasCursadas.set(new Set());
        this.materiasAprobadasGuardadas.set(new Set());
        this.limpiarFiltros();
        this.avisoPrerrequisitos.set(null);
        this.guardando.set(false);
        this.errorGuardado.set(false);
        this.detalleErrorGuardado.set(null);

        const usuario = this.usuario();
        if (!this.auth.tieneSesionValida() || !usuario) {
          this.resultado.set({ clave, estado: 'sesion', materias: [], carrera: '' });
          return;
        }

        const consulta = forkJoin({
          materias: this.materiasService.obtenerMaterias(),
          materiasAprobadas: this.materiasService.obtenerMateriasAprobadas(
            usuario.id,
            this.auth.obtenerHeadersAutenticacion()
          )
        }).subscribe({
          next: respuesta => {
            if (this.claveSesion() !== clave) {
              return;
            }
            const aprobadas = new Set(respuesta.materiasAprobadas);
            this.materiasCursadas.set(aprobadas);
            this.materiasAprobadasGuardadas.set(aprobadas);
            this.resultado.set({
              clave,
              estado: 'listo',
              materias: respuesta.materias.filter(materia =>
                this.normalizarTexto(materia.carrera ?? '') === this.normalizarTexto(usuario.carrera)
              ),
              carrera: usuario.carrera
            });
          },
          error: () => {
            if (this.claveSesion() === clave) {
              this.resultado.set({ clave, estado: 'error', materias: [], carrera: '' });
            }
          }
        });
        onCleanup(() => consulta.unsubscribe());
      });
    });
  }

  reintentar(): void {
    this.reintentos.update(valor => valor + 1);
  }

  actualizarBusqueda(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }
    this.busqueda.set(target.value);
    this.pagina.set(1);
  }

  actualizarSemestre(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLSelectElement)) {
      return;
    }
    const semestre = target.value ? Number(target.value) : null;
    this.semestreSeleccionado.set(semestre !== null && Number.isFinite(semestre) ? semestre : null);
    this.pagina.set(1);
  }

  actualizarSoloDisponibles(event: Event): void {
    const target = event.target;
    if (!(target instanceof HTMLInputElement)) {
      return;
    }
    this.soloDisponibles.set(target.checked);
    this.pagina.set(1);
  }

  limpiarFiltros(): void {
    this.busqueda.set('');
    this.semestreSeleccionado.set(null);
    this.soloDisponibles.set(false);
    this.pagina.set(1);
  }

  paginaAnterior(): void {
    this.pagina.update(actual => Math.max(1, Math.min(actual, this.totalPaginas()) - 1));
  }

  paginaSiguiente(): void {
    this.pagina.update(actual => Math.min(this.totalPaginas(), Math.min(actual, this.totalPaginas()) + 1));
  }

  private prerrequisitosPendientes(materia: MateriaTree): MateriaTree[] {
    const cursadas = this.materiasCursadas();
    return materia.prerrequisitos
      .map(sigla => this.vista().materias.find(item => item.sigla === sigla))
      .filter((requisito): requisito is MateriaTree =>
        requisito !== undefined && !cursadas.has(requisito.sigla)
      );
  }

  cambiarEstadoMateria(materia: MateriaTree): void {
    if (this.vista().estado !== 'listo' || this.guardando()) {
      return;
    }
    const actuales = this.materiasCursadas();
    if (actuales.has(materia.sigla)) {
      const dependientes = this.vista().materias.filter(candidata =>
        actuales.has(candidata.sigla) && candidata.prerrequisitos.includes(materia.sigla)
      );
      if (dependientes.length > 0) {
        this.avisoPrerrequisitos.set({
          tipo: 'dependen',
          materias: dependientes.map(({ sigla, nombre }) => ({ sigla, nombre }))
        });
        return;
      }
    } else {
      const faltantes = this.prerrequisitosPendientes(materia);
      if (faltantes.length > 0) {
        this.avisoPrerrequisitos.set({
          tipo: 'faltan',
          materias: faltantes.map(({ sigla, nombre }) => ({ sigla, nombre }))
        });
        return;
      }
    }
    this.materiasCursadas.update(actuales => {
      const siguientes = new Set(actuales);
      if (siguientes.has(materia.sigla)) {
        siguientes.delete(materia.sigla);
      } else {
        siguientes.add(materia.sigla);
      }
      return siguientes;
    });
    this.errorGuardado.set(false);
    this.detalleErrorGuardado.set(null);
  }

  cerrarAvisoPrerrequisitos(): void {
    this.avisoPrerrequisitos.set(null);
  }

  @HostListener('document:keydown.escape')
  onEscapePrerrequisitos(): void {
    if (this.avisoPrerrequisitos() !== null) {
      this.cerrarAvisoPrerrequisitos();
    }
  }

  etiquetaAccionMateria(materia: MateriaTree, estaCursada: boolean): string {
    const accion = estaCursada
      ? this.mensajes.RETURN_TO_PENDING
      : this.mensajes.MARK_AS_COMPLETED;
    return `${accion} ${materia.nombre}`;
  }

  guardarCambios(): void {
    const usuario = this.usuario();
    if (!this.puedeGuardar() || !usuario) {
      return;
    }

    const clave = this.claveSesion();
    const guardadas = this.materiasAprobadasGuardadas();
    const actuales = this.materiasCursadas();
    const agregadas = Array.from(actuales).filter(codigo => !guardadas.has(codigo));
    const quitadas = Array.from(guardadas).filter(codigo => !actuales.has(codigo));
    const headers = this.auth.obtenerHeadersAutenticacion();
    const acciones = [
      ...(agregadas.length > 0
        ? [() => this.materiasService.actualizarMateriasAprobadas(usuario.id, agregadas, headers)]
        : []),
      ...quitadas.map(codigo =>
        () => this.materiasService.eliminarMateriaAprobada(usuario.id, codigo, headers)
      )
    ];

    this.guardando.set(true);
    this.errorGuardado.set(false);
    this.detalleErrorGuardado.set(null);

    from(acciones).pipe(
      concatMap(accion => accion()),
      toArray(),
      switchMap(() => this.materiasService.obtenerMateriasAprobadas(usuario.id, headers))
    ).subscribe({
      next: materiasAprobadas => this.actualizarEstadoGuardado(clave, materiasAprobadas),
      error: error => {
        const detalle = this.mensajeError(error);
        this.materiasService.obtenerMateriasAprobadas(usuario.id, headers).subscribe({
          next: materiasAprobadas => {
            this.actualizarEstadoGuardado(clave, materiasAprobadas);
            if (this.claveSesion() === clave) {
              this.errorGuardado.set(true);
              this.detalleErrorGuardado.set(detalle);
            }
          },
          error: errorLectura => {
            if (this.claveSesion() === clave) {
              this.guardando.set(false);
              this.errorGuardado.set(true);
              this.detalleErrorGuardado.set(this.mensajeError(errorLectura));
            }
          }
        });
      }
    });
  }

  private normalizarTexto(texto: string): string {
    return texto
      .trim()
      .toLocaleLowerCase('es')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ');
  }

  private actualizarEstadoGuardado(clave: string, codigos: string[]): void {
    if (this.claveSesion() !== clave) {
      return;
    }
    const guardadas = new Set(codigos);
    this.materiasCursadas.set(guardadas);
    this.materiasAprobadasGuardadas.set(guardadas);
    this.guardando.set(false);
  }

  private mensajeError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const cuerpo: unknown = error.error;
      if (typeof cuerpo === 'string' && cuerpo.trim()) {
        return cuerpo;
      }
      if (cuerpo !== null && typeof cuerpo === 'object') {
        const detalle = (cuerpo as { message?: unknown; error?: unknown }).message
          ?? (cuerpo as { error?: unknown }).error;
        if (typeof detalle === 'string' && detalle.trim()) {
          return detalle;
        }
      }
    }
    return this.mensajes.SAVE_ERROR;
  }
}
