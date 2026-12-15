import { LoadingState } from '../../../../components/loading-state/loading-state';
import { CommonModule } from '@angular/common';
import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  OnInit,
  inject,
  signal,
  ViewChild,
} from '@angular/core';
import { Subscription } from 'rxjs';
import { ViewportPendingDirective } from '../../../../components/viewport-pending.directive';
import { INITIAL_SUBJECT_BATCH_SIZE } from '../../../../config/progressive-rendering';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MateriaTree } from '../../../../data/materias-tree.data';
import { AuthService } from '../../../../services/auth.service';
import { LanguageService } from '../../../../services/language.service';
import { MateriasTreeService } from '../../../../services/materias-tree.service';
import { MATERIAS_TREE_MESSAGES } from '../../../../strings/materias-tree/materias-tree.messages';
import { MATERIAS_TREE_MESSAGES as MATERIAS_TREE_MESSAGES_EN } from '../../../../strings/materias-tree/materias-tree-ingles.messages';

const ZOOM_MIN = 65;
const ZOOM_MAX = 100;
const ZOOM_STEP = 5;
type EstadoMateria = 'APROBADA' | 'REPROBADA' | 'PENDIENTE';

interface PositionedMateria extends MateriaTree {
  nivel: number;
  x: number;
  y: number;
}

interface SemesterColumn {
  semestre: number;
  x: number;
}

interface TreeConnection {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  fromSigla: string;
  toSigla: string;
}

interface TreeLayout {
  height: number;
  levels: number;
  width: number;
  cardWidth: number;
  cardHeight: number;
  nodes: PositionedMateria[];
  connections: TreeConnection[];
  columns: SemesterColumn[];
}

interface SemesterGroup {
  semestre: number;
  materias: MateriaTree[];
}

type MobileView = 'lista' | 'mapa';

const MOBILE_MAP_SCALE_MIN = 0.5;
const MOBILE_MAP_SCALE_MAX = 2.5;

@Component({
  selector: 'app-materias-tree',
  standalone: true,
  imports: [LoadingState, CommonModule, ViewportPendingDirective],
  templateUrl: './materias-tree.component.html',
  styleUrl: './materias-tree.component.css',
})
export class MateriasTreeComponent implements OnInit, AfterViewInit {
  private readonly languageService = inject(LanguageService);
  private readonly materiasTreeService = inject(MateriasTreeService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);
  @ViewChild('treeViewport') private viewport?: ElementRef<HTMLDivElement>;
  private manualZoom = true;
  private materiasSubscription?: Subscription;
  readonly initialBatchSize = INITIAL_SUBJECT_BATCH_SIZE;
  readonly presentedSubjects = signal<ReadonlySet<string>>(new Set());
  readonly progressiveActivated = signal(false);

  private readonly activeMapPointers = new Map<number, { x: number; y: number }>();
  private pinchStartDistance: number | null = null;
  private pinchStartScale = 1;
  private mapGestureMoved = false;
  private suppressNextMapClick = false;

  get mensajes() {
    return this.languageService.getMessages(MATERIAS_TREE_MESSAGES, MATERIAS_TREE_MESSAGES_EN);
  }

  nombreVisible(sigla: string, nombre: string): string {
    return this.mensajes.SUBJECT_NAMES[sigla as keyof typeof this.mensajes.SUBJECT_NAMES] ?? nombre;
  }

  private readonly cardWidth = 192;
  private readonly cardHeight = 104;
  private readonly columnGap = 28;
  private readonly rowGap = 86;
  private isDesktop = typeof window === 'undefined' || window.innerWidth > 768;

  readonly materias = signal<MateriaTree[]>([]);
  readonly carreras = signal<string[]>([]);
  readonly carreraSeleccionada = signal('');
  readonly estadosMateria = signal<Record<string, EstadoMateria>>({});
  readonly loadState = signal<'loading' | 'ready' | 'empty' | 'error'>('loading');
  readonly estadoSyncError = signal(false);
  readonly estadoStorageError = signal(false);
  readonly estadoCargando = signal(false);
  readonly estadoGuardando = signal(false);
  readonly errorEstadoMateria = signal<string | null>(null);
  readonly selectedSigla = signal<string | null>(null);
  readonly prerrequisitosFaltantes = signal<Array<{ sigla: string; nombre: string }> | null>(null);
  readonly zoom = signal(ZOOM_MIN);
  readonly mobileView = signal<MobileView>('lista');
  readonly mobileMapScale = signal(1);
  readonly gruposSemestres = signal<SemesterGroup[]>([]);
  readonly semestresExpandidos = signal<Set<number>>(new Set());
  private codigosAprobadosBackend: string[] = [];
  private backendEstadoDisponible = false;
  layout = this.createLayout(this.isDesktop);
  get zoomScale(): number {
    return this.zoom() / ZOOM_MAX;
  }
  get zoomAtMin(): boolean {
    return this.zoom() === ZOOM_MIN;
  }
  get zoomAtMax(): boolean {
    return this.zoom() === ZOOM_MAX;
  }
  get scaledWidth(): number {
    return this.layout.width * this.zoomScale;
  }
  get scaledHeight(): number {
    return this.layout.height * this.zoomScale;
  }
  get treeStageWidth(): number {
    return this.isDesktop ? this.scaledWidth : this.layout.width * this.mobileMapScale();
  }
  get treeStageHeight(): number {
    return this.isDesktop ? this.scaledHeight : this.layout.height * this.mobileMapScale();
  }
  get treeCanvasScale(): number {
    return this.isDesktop ? this.zoomScale : this.mobileMapScale();
  }
  get materiaSeleccionada(): MateriaTree | null {
    const sigla = this.selectedSigla();
    return this.materias().find((materia) => materia.sigla === sigla) ?? null;
  }
  get desktopView(): boolean {
    return this.isDesktop;
  }
  get canvasOffsetX(): number {
    if (!this.isDesktop || !this.viewport) {
      return 0;
    }
    return Math.max(0, (this.viewport.nativeElement.clientWidth - this.scaledWidth) / 2);
  }
  get canvasOffsetY(): number {
    if (!this.isDesktop || !this.viewport) {
      return 0;
    }
    return Math.max(0, (this.viewport.nativeElement.clientHeight - this.scaledHeight) / 2);
  }

  ngOnInit(): void {
    this.cargarCarreras();
    this.cargarEstadosMateria();
  }

  ngAfterViewInit(): void {
    setTimeout(() => {
      if (!this.manualZoom) {
        this.fitToScreen();
      }
    });
  }

  @HostListener('window:scroll')
  activateProgressiveRendering(): void {
    this.progressiveActivated.set(true);
  }

  presentSubjectAndFocus(sigla: string): void {
    this.presentSubject(sigla);
    requestAnimationFrame(() => {
      if (!this.destroyRef.destroyed) {
        const target = Array.from(this.host.nativeElement.querySelectorAll<HTMLButtonElement>(
          '[data-subject]'
        )).find((button) => button.dataset['subject'] === sigla);
        target?.focus({ preventScroll: true });
      }
    });
  }

  presentSubject(sigla: string): void {
    if (this.presentedSubjects().has(sigla)) return;
    this.presentedSubjects.update((subjects) => new Set(subjects).add(sigla));
  }

  subjectPresented(sigla: string): boolean {
    return this.presentedSubjects().has(sigla);
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    const isDesktop = window.innerWidth > 768;
    if (isDesktop !== this.isDesktop) {
      this.isDesktop = isDesktop;
      this.layout = this.createLayout(isDesktop);
      if (!isDesktop) this.mobileView.set('lista');
    }
    if (!this.manualZoom) {
      this.fitToScreen();
    }
  }

  selectMateria(sigla: string): void {
    this.selectedSigla.update((selected) => selected === sigla ? null : sigla);
  }

  clearSelection(): void {
    this.selectedSigla.set(null);
  }

  setMobileView(view: MobileView): void {
    this.mobileView.set(view);
    this.activateProgressiveRendering();
  }

  semestreExpandido(semestre: number): boolean {
    return this.semestresExpandidos().has(semestre);
  }

  onSemesterToggle(semestre: number, event: Event): void {
    const details = event.target;
    if (!(details instanceof HTMLDetailsElement)
      || details.open === this.semestreExpandido(semestre)) {
      return;
    }

    this.activateProgressiveRendering();
    this.semestresExpandidos.update((expanded) => {
      const next = new Set(expanded);
      if (details.open) {
        next.add(semestre);
      } else {
        next.delete(semestre);
      }
      return next;
    });
  }

  prerrequisitosDe(sigla: string): MateriaTree[] {
    const materia = this.materias().find((item) => item.sigla === sigla);
    return (materia?.prerrequisitos ?? [])
      .map((prerrequisito) => this.materias().find((item) => item.sigla === prerrequisito))
      .filter((item): item is MateriaTree => item !== undefined);
  }

  materiasHabilitadas(sigla: string): MateriaTree[] {
    return this.materias().filter((materia) => materia.prerrequisitos.includes(sigla));
  }

  saltarAMateria(sigla: string): void {
    const materia = this.materias().find((item) => item.sigla === sigla);
    if (!materia) {
      return;
    }

    this.presentSubject(sigla);
    this.selectedSigla.set(null);
    this.mobileView.set('lista');
    this.semestresExpandidos.update((expanded) => new Set(expanded).add(materia.semestreReferencia));
    setTimeout(() => {
      const target = document.getElementById(`mobile-subject-${sigla}`);
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    });
  }

  onMapCanvasClick(): void {
    if (this.suppressNextMapClick) {
      this.suppressNextMapClick = false;
      return;
    }
    this.clearSelection();
  }

  onMapMateriaClick(sigla: string, event: Event): void {
    event.stopPropagation();
    if (this.suppressNextMapClick) {
      this.suppressNextMapClick = false;
      return;
    }
    this.selectMateria(sigla);
  }

  startMapGesture(event: PointerEvent): void {
    if (this.isDesktop || !(event.currentTarget instanceof HTMLElement)) {
      return;
    }

    const captureTarget = event.target instanceof HTMLElement
      ? event.target
      : event.currentTarget;
    captureTarget.setPointerCapture(event.pointerId);
    this.activeMapPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (this.activeMapPointers.size === 1) {
      this.mapGestureMoved = false;
      return;
    }

    if (this.activeMapPointers.size === 2) {
      const [first, second] = Array.from(this.activeMapPointers.values());
      this.pinchStartDistance = Math.hypot(second.x - first.x, second.y - first.y);
      this.pinchStartScale = this.mobileMapScale();
    }
  }

  moveMapGesture(event: PointerEvent): void {
    if (this.isDesktop || !(event.currentTarget instanceof HTMLElement)) {
      return;
    }

    const previous = this.activeMapPointers.get(event.pointerId);
    if (!previous) {
      return;
    }

    const current = { x: event.clientX, y: event.clientY };
    this.activeMapPointers.set(event.pointerId, current);
    if (this.activeMapPointers.size >= 2 && this.pinchStartDistance) {
      event.preventDefault();
      const [first, second] = Array.from(this.activeMapPointers.values());
      const distance = Math.hypot(second.x - first.x, second.y - first.y);
      const nextScale = Math.max(
        MOBILE_MAP_SCALE_MIN,
        Math.min(
          MOBILE_MAP_SCALE_MAX,
          this.pinchStartScale * distance / this.pinchStartDistance
        )
      );
      const viewport = event.currentTarget;
      const bounds = viewport.getBoundingClientRect();
      const centerX = (first.x + second.x) / 2 - bounds.left;
      const centerY = (first.y + second.y) / 2 - bounds.top;
      const scale = this.mobileMapScale();
      const contentX = (viewport.scrollLeft + centerX) / scale;
      const contentY = (viewport.scrollTop + centerY) / scale;
      this.mobileMapScale.set(nextScale);
      requestAnimationFrame(() => {
        viewport.scrollLeft = contentX * nextScale - centerX;
        viewport.scrollTop = contentY * nextScale - centerY;
      });
      this.mapGestureMoved = true;
      return;
    }

    const deltaX = current.x - previous.x;
    const deltaY = current.y - previous.y;
    if (Math.abs(deltaX) > 2 || Math.abs(deltaY) > 2) {
      event.preventDefault();
      event.currentTarget.scrollLeft -= deltaX;
      event.currentTarget.scrollTop -= deltaY;
      this.mapGestureMoved = true;
    }
  }

  endMapGesture(event: PointerEvent): void {
    if (this.isDesktop) {
      return;
    }

    this.activeMapPointers.delete(event.pointerId);
    if (this.activeMapPointers.size < 2) {
      this.pinchStartDistance = null;
    }
    if (this.activeMapPointers.size === 0) {
      if (this.mapGestureMoved) {
        this.suppressNextMapClick = true;
        setTimeout(() => {
          this.suppressNextMapClick = false;
        });
      }
      this.mapGestureMoved = false;
    }
  }

  reintentarCarga(): void {
    if (this.carreras().length === 0) {
      this.cargarCarreras();
    } else {
      this.cargarMaterias(this.carreraSeleccionada() || undefined);
    }
  }

  onCarreraChange(event: Event): void {
    const select = event.target;
    if (!(select instanceof HTMLSelectElement)) {
      return;
    }
    this.seleccionarCarrera(select.value);
  }

  seleccionarCarrera(carrera: string): void {
    if (!this.carreras().includes(carrera)) {
      console.error(`Carrera no disponible para la malla: ${carrera}`);
      return;
    }
    this.carreraSeleccionada.set(carrera);
    this.selectedSigla.set(null);
    this.manualZoom = true;
    this.cargarMaterias(carrera);
  }

  reintentarSincronizacionEstados(): void {
    this.cargarEstadosMateria();
  }

  estadoMateria(sigla: string): EstadoMateria {
    return this.estadosMateria()[sigla] ?? 'PENDIENTE';
  }

  etiquetaEstadoMateria(estado: EstadoMateria): string {
    switch (estado) {
      case 'APROBADA':
        return this.mensajes.STATUS_APPROVED;
      case 'REPROBADA':
        return this.mensajes.STATUS_FAILED;
      case 'PENDIENTE':
        return this.mensajes.STATUS_PENDING;
    }
  }

  iconoEstadoMateria(estado: EstadoMateria): string {
    switch (estado) {
      case 'APROBADA':
        return '✓';
      case 'REPROBADA':
        return '×';
      case 'PENDIENTE':
        return '○';
    }
  }

  onEstadoMateriaChange(event: Event): void {
    const select = event.target;
    const materiaSeleccionada = this.selectedSigla();
    if (!(select instanceof HTMLSelectElement) || !materiaSeleccionada) {
      return;
    }

    if (!esEstadoMateria(select.value)) {
      console.error(`Estado de materia no válido: ${select.value}`);
      return;
    }
    this.actualizarEstadoMateria(materiaSeleccionada, select.value);
    select.value = this.estadoMateria(materiaSeleccionada);
  }

  cerrarAvisoPrerrequisitos(): void {
    this.prerrequisitosFaltantes.set(null);
  }

  @HostListener('document:keydown.escape')
  onEscapePrerrequisitos(): void {
    if (this.prerrequisitosFaltantes() !== null) {
      this.cerrarAvisoPrerrequisitos();
      return;
    }

    if (!this.isDesktop && this.selectedSigla() !== null) {
      this.clearSelection();
    }
  }

  actualizarEstadoMateria(sigla: string, estado: EstadoMateria): void {
    const estados = { ...this.estadosMateria() };
    if (estado === 'APROBADA') {
      const materias = this.materias();
      const materia = materias.find((m) => m.sigla === sigla);
      const faltantes = (materia?.prerrequisitos ?? []).filter(
        (p) => materias.some((m) => m.sigla === p) && this.estadoMateria(p) !== 'APROBADA'
      );
      if (faltantes.length > 0) {
        this.prerrequisitosFaltantes.set(faltantes.map((prerrequisito) => {
          const materiaPrerrequisito = materias.find((m) => m.sigla === prerrequisito);
          return {
            sigla: prerrequisito,
            nombre: this.nombreVisible(prerrequisito, materiaPrerrequisito?.nombre ?? prerrequisito),
          };
        }));
        return;
      }
    }
    if (estado === 'PENDIENTE') {
      estados[sigla] = 'PENDIENTE';
    } else {
      estados[sigla] = estado;
    }
    this.estadosMateria.set(estados);
    this.guardarEstadosLocales(estados);

    const estudiante = this.estudianteAutenticado();
    if (!estudiante) {
      return;
    }
    if (!this.backendEstadoDisponible) {
      this.estadoSyncError.set(true);
      return;
    }

    const codigosAprobados = new Set(this.codigosAprobadosBackend);
    if (estado === 'APROBADA') {
      codigosAprobados.add(sigla);
    } else {
      codigosAprobados.delete(sigla);
    }

    this.estadoGuardando.set(true);
    this.materiasTreeService.actualizarMateriasAprobadas(
      estudiante.id,
      Array.from(codigosAprobados),
      this.authService.obtenerHeadersAutenticacion()
    ).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (codigos) => {
        this.codigosAprobadosBackend = codigos;
        this.estadoSyncError.set(false);
        this.estadoGuardando.set(false);
      },
      error: (error: unknown) => {
        console.error('No se pudo sincronizar el estado de materias con el backend.', error);
        this.estadoSyncError.set(true);
        this.estadoGuardando.set(false);
      },
    });
  }

  private cargarEstadosMateria(): void {
    const estadosLocales = this.leerEstadosLocales();
    this.estadosMateria.set(estadosLocales);

    const estudiante = this.estudianteAutenticado();
    if (!estudiante) {
      return;
    }

    this.estadoCargando.set(true);
    this.materiasTreeService.obtenerMateriasAprobadas(
      estudiante.id,
      this.authService.obtenerHeadersAutenticacion()
    ).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (codigos) => {
        this.codigosAprobadosBackend = codigos;
        this.backendEstadoDisponible = true;
        const estadosDelServidor: Record<string, EstadoMateria> = {};
        codigos.forEach((codigo) => {
          estadosDelServidor[codigo] = 'APROBADA';
        });
        this.estadosMateria.set({ ...estadosDelServidor, ...estadosLocales });
        this.estadoSyncError.set(false);
        this.estadoCargando.set(false);
      },
      error: (error: unknown) => {
        console.error('No se pudieron cargar los estados de materias del backend.', error);
        this.backendEstadoDisponible = false;
        this.estadoSyncError.set(true);
        this.estadoCargando.set(false);
      },
    });
  }

  private estudianteAutenticado(): { id: number } | null {
    const estudiante = this.authService.obtenerUsuario();
    return estudiante && this.authService.tieneSesionValida()
      ? { id: estudiante.id }
      : null;
  }

  private leerEstadosLocales(): Record<string, EstadoMateria> {
    const clave = this.claveEstadosLocales();
    let json: string | null;
    try {
      json = localStorage.getItem(clave);
    } catch (error) {
      console.error('No se pudieron leer localmente los estados de materias.', error);
      this.estadoStorageError.set(true);
      return {};
    }
    if (!json) {
      return {};
    }

    let estadosGuardados: unknown;
    try {
      estadosGuardados = JSON.parse(json);
    } catch (error) {
      console.error('El estado local de materias no contiene JSON válido.', error);
      localStorage.removeItem(clave);
      return {};
    }

    if (!estadosGuardados || typeof estadosGuardados !== 'object' || Array.isArray(estadosGuardados)) {
      console.error('El estado local de materias tiene un formato no válido.');
      localStorage.removeItem(clave);
      return {};
    }

    return Object.fromEntries(
      Object.entries(estadosGuardados).filter(
        (entry): entry is [string, EstadoMateria] =>
          esEstadoMateria(entry[1])
      )
    );
  }

  private guardarEstadosLocales(estados: Record<string, EstadoMateria>): void {
    try {
      // TODO: Persistir REPROBADA en el backend cuando exista un estado por materia.
      localStorage.setItem(this.claveEstadosLocales(), JSON.stringify(estados));
      this.estadoStorageError.set(false);
    } catch (error) {
      console.error('No se pudieron guardar localmente los estados de materias.', error);
      this.estadoStorageError.set(true);
    }

  }

  private claveEstadosLocales(): string {
    const estudianteId = this.authService.obtenerUsuario()?.id ?? 'anonymous';
    return `unihub:materias-tree:status:${estudianteId}`;
  }

  private cargarCarreras(): void {
    this.loadState.set('loading');
    this.materiasTreeService.obtenerCarreras()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (respuesta) => {
          const carreras = Array.from(new Set(
            respuesta.filter((carrera) => carrera.trim().length > 0)
          ));
          this.carreras.set(carreras);
          if (carreras.length === 0) {
            this.carreraSeleccionada.set('');
            this.materias.set([]);
            this.gruposSemestres.set([]);
            this.layout = this.createLayout(this.isDesktop);
            this.loadState.set('empty');
            return;
          }

          const normalizar = (texto: string) =>
            texto.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

          const carreraActual = this.authService.obtenerUsuario()?.carrera ?? '';
          const seleccionada =
            carreras.find((c) => normalizar(c) === normalizar(carreraActual)) ??
            carreras[0];
          this.carreraSeleccionada.set(seleccionada);
          this.cargarMaterias(seleccionada);
        },
        error: (error: unknown) => {
          console.error('No se pudieron cargar las carreras de la malla.', error);
          this.carreras.set([]);
          this.carreraSeleccionada.set('');
          this.materias.set([]);
          this.gruposSemestres.set([]);
          this.layout = this.createLayout(this.isDesktop);
          this.loadState.set('error');
        },
      });
  }

  private cargarMaterias(carrera?: string): void {
    this.materiasSubscription?.unsubscribe();
    this.selectedSigla.set(null);
    this.progressiveActivated.set(false);
    this.presentedSubjects.set(new Set());
    this.materias.set([]);
    this.gruposSemestres.set([]);
    this.layout = this.createLayout(this.isDesktop);
    this.loadState.set('loading');
    this.materiasSubscription = this.materiasTreeService.obtenerMaterias(carrera)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (materias) => {
          materias = [...materias].sort((a, b) => a.semestreReferencia - b.semestreReferencia);
          const initialSubjects = materias.slice(0, INITIAL_SUBJECT_BATCH_SIZE);
          this.presentedSubjects.set(new Set(initialSubjects.map((materia) => materia.sigla)));
          this.materias.set(materias);
          this.gruposSemestres.set(this.agruparPorSemestre(materias));
          const firstSemester = materias.length > 0
            ? Math.min(...materias.map((materia) => materia.semestreReferencia))
            : null;
          this.semestresExpandidos.set(
            firstSemester === null ? new Set() : new Set([firstSemester])
          );
          if (!this.isDesktop) {
            this.mobileMapScale.set(1);
          }
          this.selectedSigla.set(null);
          this.layout = this.createLayout(this.isDesktop);
          this.loadState.set(materias.length > 0 ? 'ready' : 'empty');
          if (materias.length > 0) {
            setTimeout(() => {
              if (!this.manualZoom) {
                this.fitToScreen();
              }
            });
          }
        },
        error: () => {
          this.materias.set([]);
          this.gruposSemestres.set([]);
          this.semestresExpandidos.set(new Set());
          this.layout = this.createLayout(this.isDesktop);
          this.loadState.set('error');
        },
      });
  }

  private agruparPorSemestre(materias: MateriaTree[]): SemesterGroup[] {
    const materiasPorSemestre = new Map<number, MateriaTree[]>();
    materias.forEach((materia) => {
      const semestre = materiasPorSemestre.get(materia.semestreReferencia) ?? [];
      semestre.push(materia);
      materiasPorSemestre.set(materia.semestreReferencia, semestre);
    });

    return Array.from(materiasPorSemestre, ([semestre, materiasDelSemestre]) => ({
      semestre,
      materias: materiasDelSemestre,
    })).sort((first, second) => first.semestre - second.semestre);
  }

  zoomIn(): void {
    this.activateProgressiveRendering();
    this.manualZoom = true;
    this.zoom.update((value) => Math.min(ZOOM_MAX, value + ZOOM_STEP));
  }

  zoomOut(): void {
    this.activateProgressiveRendering();
    this.manualZoom = true;
    this.zoom.update((value) => Math.max(ZOOM_MIN, value - ZOOM_STEP));
  }

  resetZoom(): void {
    this.activateProgressiveRendering();
    this.manualZoom = true;
    this.zoom.set(ZOOM_MAX);
  }

  fitToScreen(): void {
    this.activateProgressiveRendering();
    const viewport = this.viewport?.nativeElement;
    if (
      !this.isDesktop
      || !viewport
      || viewport.clientWidth === 0
      || viewport.clientHeight === 0
      || this.layout.width === 0
      || this.layout.height === 0
    ) {
      return;
    }

    const scalePercent = Math.min(
      ZOOM_MAX,
      (viewport.clientWidth - 24) / this.layout.width * ZOOM_MAX,
      (viewport.clientHeight - 24) / this.layout.height * ZOOM_MAX
    );
    const roundedZoom = Math.floor(scalePercent / ZOOM_STEP) * ZOOM_STEP;
    this.zoom.set(Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, roundedZoom)));
    this.manualZoom = false;
  }

  isNodeHighlighted(node: PositionedMateria): boolean {
    const selected = this.selectedSigla();
    if (!selected) {
      return true;
    }

    const selectedMateria = this.materias().find((materia) => materia.sigla === selected);
    return node.sigla === selected
      || node.prerrequisitos.includes(selected)
      || Boolean(selectedMateria?.prerrequisitos.includes(node.sigla));
  }

  isConnectionHighlighted(connection: TreeConnection): boolean {
    const selected = this.selectedSigla();
    return Boolean(selected)
      && (connection.fromSigla === selected
      || connection.toSigla === selected);
  }

  trackBySigla(_: number, materia: PositionedMateria): string {
    return materia.sigla;
  }

  private createLayout(isDesktop: boolean): TreeLayout {
    return isDesktop ? this.createSemesterLayout() : this.createDependencyLayout();
  }

  private createSemesterLayout(): TreeLayout {
    const cardWidth = 176;
    const cardHeight = 86;
    const columnGap = 16;
    const rowGap = 12;
    const materias = this.materias();
    if (materias.length === 0) {
      return {
        height: 0,
        levels: 0,
        width: 0,
        cardWidth,
        cardHeight,
        nodes: [],
        connections: [],
        columns: [],
      };
    }
    const semesters = Array.from(
      new Set(materias.map((materia) => materia.semestreReferencia))
    ).sort((first, second) => first - second);
    const nodesBySemester = new Map<number, MateriaTree[]>();
    materias.forEach((materia) => {
      const semesterNodes = nodesBySemester.get(materia.semestreReferencia) ?? [];
      semesterNodes.push(materia);
      nodesBySemester.set(materia.semestreReferencia, semesterNodes);
    });

    const columns = semesters.map((semestre, index) => ({
      semestre,
      x: 24 + index * (cardWidth + columnGap),
    }));
    const maxRows = Math.max(...Array.from(nodesBySemester.values(), (nodes) => nodes.length));
    const width = columns[columns.length - 1].x + cardWidth + 24;
    const height = 60 + maxRows * (cardHeight + rowGap);
    const positionedNodes: PositionedMateria[] = [];
    const nodesBySigla = new Map<string, PositionedMateria>();

    columns.forEach((column) => {
      const semesterNodes = nodesBySemester.get(column.semestre) ?? [];
      semesterNodes.forEach((materia, index) => {
        const node: PositionedMateria = {
          ...materia,
          nivel: column.semestre - 1,
          x: column.x,
          y: 60 + index * (cardHeight + rowGap),
        };
        positionedNodes.push(node);
        nodesBySigla.set(node.sigla, node);
      });
    });

    const connections: TreeConnection[] = [];
    positionedNodes.forEach((node) => {
      node.prerrequisitos.forEach((prerequisite) => {
        const prerequisiteNode = nodesBySigla.get(prerequisite);
        if (!prerequisiteNode) {
          return;
        }
        connections.push({
          fromX: prerequisiteNode.x + cardWidth,
          fromY: prerequisiteNode.y + cardHeight / 2,
          toX: node.x,
          toY: node.y + cardHeight / 2,
          fromSigla: prerequisite,
          toSigla: node.sigla,
        });
      });
    });

    return {
      height,
      levels: semesters.length,
      width,
      cardWidth,
      cardHeight,
      nodes: positionedNodes,
      connections,
      columns,
    };
  }

  private createDependencyLayout(): TreeLayout {
    const materias = this.materias();
    if (materias.length === 0) {
      return {
        height: 0,
        levels: 0,
        width: 0,
        cardWidth: this.cardWidth,
        cardHeight: this.cardHeight,
        nodes: [],
        connections: [],
        columns: [],
      };
    }
    const materiaBySigla = new Map(materias.map((materia) => [materia.sigla, materia]));
    const levelCache = new Map<string, number>();
    const resolving = new Set<string>();

    const getLevel = (sigla: string): number => {
      const cachedLevel = levelCache.get(sigla);
      if (cachedLevel !== undefined) {
        return cachedLevel;
      }

      if (resolving.has(sigla)) {
        return 0;
      }

      const materia = materiaBySigla.get(sigla);
      if (!materia || materia.prerrequisitos.length === 0) {
        levelCache.set(sigla, 0);
        return 0;
      }

      resolving.add(sigla);
      const level = 1 + Math.max(...materia.prerrequisitos.map(getLevel));
      resolving.delete(sigla);
      levelCache.set(sigla, level);
      return level;
    };

    const nodesByLevel = new Map<number, MateriaTree[]>();

    materias.forEach((materia) => {
      const level = getLevel(materia.sigla);
      const levelNodes = nodesByLevel.get(level) ?? [];
      levelNodes.push(materia);
      nodesByLevel.set(level, levelNodes);
    });

    const levels = Math.max(...nodesByLevel.keys()) + 1;
    const maxNodesInLevel = Math.max(
      ...Array.from(nodesByLevel.values(), (nodes) => nodes.length)
    );

    const width = Math.max(
      980,
      maxNodesInLevel * (this.cardWidth + this.columnGap) + 96
    );

    const height = levels * (this.cardHeight + this.rowGap) + 36;
    const positionedNodes: PositionedMateria[] = [];
    const nodesBySigla = new Map<string, PositionedMateria>();

    nodesByLevel.forEach((levelNodes, level) => {
      const levelWidth =
        levelNodes.length * this.cardWidth +
        (levelNodes.length - 1) * this.columnGap;

      const startX = (width - levelWidth) / 2;

      levelNodes.forEach((materia, index) => {
        const node: PositionedMateria = {
          ...materia,
          nivel: level,
          x: startX + index * (this.cardWidth + this.columnGap),
          y: 18 + level * (this.cardHeight + this.rowGap),
        };

        positionedNodes.push(node);
        nodesBySigla.set(node.sigla, node);
      });
    });

    const connections: TreeConnection[] = [];

    positionedNodes.forEach((node) => {
      node.prerrequisitos.forEach((prerequisite) => {
        const prerequisiteNode = nodesBySigla.get(prerequisite);

        if (!prerequisiteNode) {
          return;
        }

        connections.push({
          fromX: prerequisiteNode.x + this.cardWidth / 2,
          fromY: prerequisiteNode.y + this.cardHeight,
          toX: node.x + this.cardWidth / 2,
          toY: node.y,
          fromSigla: prerequisite,
          toSigla: node.sigla,
        });
      });
    });

    return {
      height,
      levels,
      width,
      cardWidth: this.cardWidth,
      cardHeight: this.cardHeight,
      nodes: positionedNodes,
      connections,
      columns: [],
    };
  }
}

function esEstadoMateria(estado: unknown): estado is EstadoMateria {
  return estado === 'APROBADA' || estado === 'REPROBADA' || estado === 'PENDIENTE';
}
