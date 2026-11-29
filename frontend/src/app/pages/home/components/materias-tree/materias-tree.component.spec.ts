import { HttpHeaders } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MateriaTree } from '../../../../data/materias-tree.data';
import { LoginResponse } from '../../../../models/login';
import { AuthService } from '../../../../services/auth.service';
import { LanguageService } from '../../../../services/language.service';
import { MateriasTreeService } from '../../../../services/materias-tree.service';
import { MATERIAS_TREE_MESSAGES } from '../../../../strings/materias-tree/materias-tree.messages';
import { MATERIAS_TREE_MESSAGES as MATERIAS_TREE_MESSAGES_EN } from '../../../../strings/materias-tree/materias-tree-ingles.messages';
import { MateriasTreeComponent } from './materias-tree.component';

const TEST_MATERIAS: MateriaTree[] = [
  {
    sigla: 'MAT-123',
    nombre: 'Álgebra Lineal',
    creditos: 0,
    area: 'CIENCIAS_BASICAS',
    semestreReferencia: 1,
    prerrequisitos: [],
  },
  {
    sigla: 'SIS-111',
    nombre: 'Introducción a la Programación',
    creditos: 0,
    area: 'ING_SOFTWARE',
    semestreReferencia: 1,
    prerrequisitos: [],
  },
  {
    sigla: 'MAT-132',
    nombre: 'Cálculo I',
    creditos: 0,
    area: 'CIENCIAS_BASICAS',
    semestreReferencia: 2,
    prerrequisitos: ['MAT-123'],
  },
];

describe('MateriasTreeComponent', () => {
  let component: MateriasTreeComponent;
  let fixture: ComponentFixture<MateriasTreeComponent>;
  const materiasTreeServiceStub = {
    obtenerCarreras: vi.fn(() => of(['Ingeniería de Sistemas', 'Ingeniería Informática'])),
    obtenerMaterias: vi.fn(() => of(TEST_MATERIAS)),
    obtenerMateriasAprobadas: vi.fn(() => of([] as string[])),
    actualizarMateriasAprobadas: vi.fn((_: number, codigos: string[]) => of(codigos)),
  };
  const authServiceStub = {
    obtenerUsuario: vi.fn((): LoginResponse | null => null),
    tieneSesionValida: vi.fn(() => false),
    obtenerHeadersAutenticacion: vi.fn(() => new HttpHeaders()),
  };

  beforeEach(async () => {
    localStorage.clear();
    materiasTreeServiceStub.obtenerCarreras.mockReset();
    materiasTreeServiceStub.obtenerMaterias.mockReset();
    materiasTreeServiceStub.obtenerMateriasAprobadas.mockReset();
    materiasTreeServiceStub.actualizarMateriasAprobadas.mockReset();
    authServiceStub.obtenerUsuario.mockReset();
    authServiceStub.tieneSesionValida.mockReset();
    authServiceStub.obtenerHeadersAutenticacion.mockReset();
    materiasTreeServiceStub.obtenerCarreras.mockReturnValue(
      of(['Ingeniería de Sistemas', 'Ingeniería Informática'])
    );
    materiasTreeServiceStub.obtenerMaterias.mockReturnValue(of(TEST_MATERIAS));
    materiasTreeServiceStub.obtenerMateriasAprobadas.mockReturnValue(of([]));
    materiasTreeServiceStub.actualizarMateriasAprobadas.mockImplementation(
      (_estudianteId, codigos) => of(codigos)
    );
    authServiceStub.obtenerUsuario.mockReturnValue(null);
    authServiceStub.tieneSesionValida.mockReturnValue(false);
    authServiceStub.obtenerHeadersAutenticacion.mockReturnValue(new HttpHeaders());

    await TestBed.configureTestingModule({
      imports: [MateriasTreeComponent],
      providers: [
        { provide: MateriasTreeService, useValue: materiasTreeServiceStub },
        { provide: AuthService, useValue: authServiceStub },
      ],
    }).compileComponents();

    TestBed.inject(LanguageService).setLanguage('es');
    fixture = TestBed.createComponent(MateriasTreeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('keeps the manual zoom after changing careers', async () => {
    const viewport = fixture.nativeElement.querySelector('.tree-viewport') as HTMLDivElement;
    Object.defineProperties(viewport, {
      clientWidth: { configurable: true, value: 400 },
      clientHeight: { configurable: true, value: 300 },
    });
    component.resetZoom();
    component.zoomOut();
    expect(component.zoom()).toBe(95);

    component.seleccionarCarrera('Ingeniería Informática');
    await new Promise<void>((resolve) => setTimeout(resolve, 0));

    expect(component.zoom()).toBe(95);
  });

  it('creates and loads materias from the service', () => {
    expect(component).toBeTruthy();
    expect(component.materias()).toEqual(TEST_MATERIAS);
    expect(component.carreraSeleccionada()).toBe('Ingeniería de Sistemas');
    expect(component.loadState()).toBe('ready');
  });

  it('shows a retry action when loading fails', () => {
    materiasTreeServiceStub.obtenerMaterias.mockImplementationOnce(
      () => throwError(() => new Error('offline'))
    );

    component.reintentarCarga();
    fixture.detectChanges();

    expect(component.loadState()).toBe('error');
    expect(fixture.nativeElement.textContent).toContain(MATERIAS_TREE_MESSAGES.RETRY);
  });

  it('shows a clear message when the backend returns no subjects', () => {
    materiasTreeServiceStub.obtenerMaterias.mockImplementationOnce(() => of([]));

    component.reintentarCarga();
    fixture.detectChanges();

    expect(component.loadState()).toBe('empty');
    expect(fixture.nativeElement.textContent)
      .toContain('No hay materias disponibles para la carrera: Ingeniería de Sistemas');
  });

  it('reloads materias for the selected career and shows an empty-career message', () => {
    materiasTreeServiceStub.obtenerMaterias.mockImplementationOnce(() => of([]));

    component.seleccionarCarrera('Ingeniería Informática');
    fixture.detectChanges();

    expect(component.carreraSeleccionada()).toBe('Ingeniería Informática');
    expect(materiasTreeServiceStub.obtenerMaterias)
      .toHaveBeenLastCalledWith('Ingeniería Informática');
    expect(component.loadState()).toBe('empty');
    expect(fixture.nativeElement.textContent)
      .toContain('No hay materias disponibles para la carrera: Ingeniería Informática');
  });

  it('exposes an accessible career selector on desktop', () => {
    const careerSelect = fixture.nativeElement.querySelector(
      '.tree-career-control select'
    ) as HTMLSelectElement;

    expect(careerSelect.getAttribute('aria-label'))
      .toBe(MATERIAS_TREE_MESSAGES.CAREER_FILTER_LABEL);
    expect(careerSelect.value).toBe('Ingeniería de Sistemas');
  });

  it('prefers the authenticated student career when available', () => {
    authServiceStub.obtenerUsuario.mockReturnValue({
      id: 42,
      nombre: 'Estudiante',
      telefono: '',
      correoElectronico: 'estudiante@example.test',
      carrera: 'Ingeniería Informática',
      accessToken: 'token',
    });
    component.carreras.set([]);

    component.reintentarCarga();

    expect(component.carreraSeleccionada()).toBe('Ingeniería Informática');
    expect(materiasTreeServiceStub.obtenerMaterias)
      .toHaveBeenLastCalledWith('Ingeniería Informática');
  });

  it('creates semester columns and prerequisite connections', () => {
    expect(component.layout.nodes.length).toBe(component.materias().length);
    expect(component.layout.columns.map((column) => column.semestre)).toEqual([1, 2]);
    expect(component.layout.connections).toContainEqual(
      expect.objectContaining({ fromSigla: 'MAT-123', toSigla: 'MAT-132' })
    );
    component.layout.columns.forEach((column) => {
      const semesterNodes = component.layout.nodes.filter(
        (node) => node.semestreReferencia === column.semestre
      );
      expect(new Set(semesterNodes.map((node) => node.x)).size).toBe(1);
    });
  });

  it('loads the localized messages and subject names', () => {
    const languageService = fixture.debugElement.injector.get(LanguageService);
    const firstNode = component.layout.nodes[0];

    expect(component.mensajes).toBe(MATERIAS_TREE_MESSAGES);
    expect(component.mensajes.ARIA_LABEL).toBe('Malla curricular de materias');
    expect(component.nombreVisible(firstNode.sigla, firstNode.nombre)).toBe('Álgebra Lineal');

    languageService.setLanguage('en');
    fixture.detectChanges();

    expect(component.layout.nodes.every((node) =>
      component.nombreVisible(node.sigla, node.nombre)
        === MATERIAS_TREE_MESSAGES_EN.SUBJECT_NAMES[
          node.sigla as keyof typeof MATERIAS_TREE_MESSAGES_EN.SUBJECT_NAMES
        ]
    )).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Linear Algebra');
    expect(fixture.nativeElement.querySelector('.materia-node')?.getAttribute('aria-label'))
      .toContain('Linear Algebra');
  });

  it('preserves selecting a subject and highlighting prerequisites', () => {
    const node = fixture.nativeElement.querySelector('.materia-node') as HTMLButtonElement;
    node.click();

    expect(component.selectedSigla()).toBe(component.layout.nodes[0].sigla);

    component.clearSelection();
    component.selectMateria('MAT-123');
    const enabledMateria = component.layout.nodes.find((materia) => materia.sigla === 'MAT-132');
    expect(enabledMateria).toBeDefined();
    expect(component.isNodeHighlighted(enabledMateria!)).toBe(true);
    expect(component.isConnectionHighlighted(component.layout.connections[0])).toBe(true);
  });

  it('toggles and clears the selected subject', () => {
    component.selectMateria('MAT-123');
    expect(component.selectedSigla()).toBe('MAT-123');

    component.selectMateria('MAT-123');
    expect(component.selectedSigla()).toBeNull();

    component.selectMateria('MAT-123');
    component.clearSelection();
    expect(component.selectedSigla()).toBeNull();
  });

  it('stores failed statuses locally and syncs approved codes for signed-in students', () => {
    authServiceStub.obtenerUsuario.mockReturnValue({
      id: 42,
      nombre: 'Estudiante',
      telefono: '',
      correoElectronico: 'estudiante@example.test',
      carrera: 'Ingeniería de Sistemas',
      accessToken: 'token',
    });
    authServiceStub.tieneSesionValida.mockReturnValue(true);
    materiasTreeServiceStub.obtenerMateriasAprobadas.mockReturnValue(of(['SIS-111']));

    component.reintentarSincronizacionEstados();

    expect(component.estadoMateria('SIS-111')).toBe('APROBADA');
    component.actualizarEstadoMateria('MAT-123', 'REPROBADA');

    expect(component.estadoMateria('MAT-123')).toBe('REPROBADA');
    expect(materiasTreeServiceStub.actualizarMateriasAprobadas)
      .toHaveBeenCalledWith(42, ['SIS-111'], expect.any(HttpHeaders));
    expect(localStorage.getItem('unihub:materias-tree:status:42'))
      .toContain('"MAT-123":"REPROBADA"');
  });

  it('keeps zoom within limits and preserves manual zoom on resize', () => {
    const viewport = fixture.nativeElement.querySelector('.tree-viewport') as HTMLDivElement;
    Object.defineProperties(viewport, {
      clientWidth: { configurable: true, value: 1600 },
      clientHeight: { configurable: true, value: 900 },
    });

    component.fitToScreen();
    expect(component.zoom()).toBe(100);

    component.zoomOut();
    expect(component.zoom()).toBe(95);
    Object.defineProperty(viewport, 'clientWidth', { configurable: true, value: 800 });
    component.onWindowResize();
    expect(component.zoom()).toBe(95);

    Object.defineProperties(viewport, {
      clientWidth: { configurable: true, value: 100 },
      clientHeight: { configurable: true, value: 100 },
    });
    component.fitToScreen();
    expect(component.zoom()).toBe(65);
    expect(component.scaledWidth).toBeGreaterThan(100);
  });

    it('disables the zoom buttons at their limits', () => {
    const zoomOutButton = fixture.nativeElement.querySelector(
      `[aria-label="${MATERIAS_TREE_MESSAGES.ZOOM_OUT_ARIA_LABEL}"]`
    ) as HTMLButtonElement;
    const zoomInButton = fixture.nativeElement.querySelector(
      `[aria-label="${MATERIAS_TREE_MESSAGES.ZOOM_IN_ARIA_LABEL}"]`
    ) as HTMLButtonElement;

    component.resetZoom();
    fixture.detectChanges();

    expect(component.zoom()).toBe(100);
    expect(zoomOutButton.disabled).toBe(false);
    expect(zoomInButton.disabled).toBe(true);

    for (let index = 0; index < 10; index++) {
      component.zoomOut();
    }

    fixture.detectChanges();
    expect(component.zoom()).toBe(65);
    expect(zoomOutButton.disabled).toBe(true);
    expect(zoomInButton.disabled).toBe(false);
  });
 });
