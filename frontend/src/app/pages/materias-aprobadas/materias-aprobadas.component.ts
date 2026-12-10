import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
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
  private readonly errorGuardado = signal(false);

  readonly vista = computed<ResultadoMaterias>(() => {
    const clave = this.claveSesion();
    return this.resultado().clave === clave
      ? this.resultado()
      : { clave, estado: clave ? 'cargando' : 'sesion', materias: [], carrera: '' };
  });
  readonly cantidadCursada = computed(() => this.materiasCompletadas().length);
  readonly materiasPorCursar = computed(() =>
    this.vista().materias.filter(materia => !this.materiasCursadas().has(materia.sigla))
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
      return this.mensajes.SAVE_ERROR;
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
        this.guardando.set(false);
        this.errorGuardado.set(false);

        const usuario = this.usuario();
        if (!this.auth.tieneSesionValida() || !usuario) {
          this.resultado.set({ clave, estado: 'sesion', materias: [], carrera: '' });
          return;
        }

        const consulta = forkJoin({
          materias: this.materiasService.obtenerMaterias(usuario.carrera),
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
              materias: respuesta.materias,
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

  cambiarEstadoMateria(materia: MateriaTree): void {
    if (this.vista().estado !== 'listo' || this.guardando()) {
      return;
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
    this.guardando.set(true);
    this.errorGuardado.set(false);
    this.materiasService.actualizarMateriasAprobadas(
      usuario.id,
      Array.from(this.materiasCursadas()),
      this.auth.obtenerHeadersAutenticacion()
    ).subscribe({
      next: materiasAprobadas => {
        if (this.claveSesion() !== clave) {
          return;
        }
        const aprobadas = new Set(materiasAprobadas);
        this.materiasCursadas.set(aprobadas);
        this.materiasAprobadasGuardadas.set(aprobadas);
        this.guardando.set(false);
      },
      error: () => {
        if (this.claveSesion() === clave) {
          this.guardando.set(false);
          this.errorGuardado.set(true);
        }
      }
    });
  }
}
