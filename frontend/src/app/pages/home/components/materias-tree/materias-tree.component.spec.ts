import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach } from 'vitest';

import { MateriasTreeComponent } from './materias-tree.component';
import { MATERIAS_TREE_MESSAGES } from '../../../../strings/materias-tree/materias-tree.messages';
import { MATERIAS_TREE_MESSAGES as MATERIAS_TREE_MESSAGES_EN } from '../../../../strings/materias-tree/materias-tree-ingles.messages';
import { LanguageService } from '../../../../services/language.service';

describe('MateriasTreeComponent', () => {
  let component: MateriasTreeComponent;
  let fixture: ComponentFixture<MateriasTreeComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MateriasTreeComponent],
    }).compileComponents();

    TestBed.inject(LanguageService).setLanguage('es');
    fixture = TestBed.createComponent(MateriasTreeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('debería crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debería cargar las materias del árbol', () => {
    expect(component.materias.length).toBeGreaterThan(0);
  });

  it('debería generar un layout con nodos y dimensiones válidas', () => {
    expect(component.layout.nodes.length).toBe(component.materias.length);
    expect(component.layout.width).toBeGreaterThan(0);
    expect(component.layout.height).toBeGreaterThan(0);
    expect(component.layout.levels).toBeGreaterThan(0);
  });

  it('debería organizar las materias en columnas de semestre alineadas', () => {
    expect(component.layout.columns.map((column) => column.semestre)).toEqual(
      Array.from(new Set(component.materias.map((materia) => materia.semestreReferencia)))
        .sort((first, second) => first - second)
    );

    component.layout.columns.forEach((column) => {
      const semesterNodes = component.layout.nodes.filter(
        (node) => node.semestreReferencia === column.semestre
      );
      expect(new Set(semesterNodes.map((node) => node.x)).size).toBe(1);
    });
  });

  it('debería cargar correctamente los mensajes del componente', () => {
    expect(component.mensajes).toBe(MATERIAS_TREE_MESSAGES);
    expect(component.mensajes.ARIA_LABEL).toBe(
      'Malla curricular de materias'
    );
  });

  it('localizes all subject names and accessibility labels in both directions', () => {
    const languageService = fixture.debugElement.injector.get(LanguageService);
    const firstNode = component.layout.nodes[0];

    expect(component.nombreVisible(firstNode.sigla, firstNode.nombre)).toBe(
      MATERIAS_TREE_MESSAGES.SUBJECT_NAMES[firstNode.sigla as keyof typeof MATERIAS_TREE_MESSAGES.SUBJECT_NAMES]
    );

    languageService.setLanguage('en');
    fixture.detectChanges();

    expect(component.layout.nodes.every((node) =>
      component.nombreVisible(node.sigla, node.nombre)
        === MATERIAS_TREE_MESSAGES_EN.SUBJECT_NAMES[node.sigla as keyof typeof MATERIAS_TREE_MESSAGES_EN.SUBJECT_NAMES]
    )).toBe(true);
    expect(Object.keys(MATERIAS_TREE_MESSAGES_EN.SUBJECT_NAMES))
      .toHaveLength(component.layout.nodes.length);
    expect(fixture.nativeElement.textContent).toContain('Linear Algebra');
    expect(fixture.nativeElement.querySelector('.materia-node')?.getAttribute('aria-label'))
      .toContain(MATERIAS_TREE_MESSAGES_EN.SUBJECT_NAMES[firstNode.sigla as keyof typeof MATERIAS_TREE_MESSAGES_EN.SUBJECT_NAMES]);

    languageService.setLanguage('es');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Álgebra Lineal');
  });

  it('debería seleccionar una materia', () => {
    const materia = component.materias[0];

    component.selectMateria(materia.sigla);

    expect(component.selectedSigla()).toBe(materia.sigla);
  });

  it('debería mantener la selección al hacer clic en una materia', () => {
    const node = fixture.nativeElement.querySelector('.materia-node') as HTMLButtonElement;

    node.click();

    expect(component.selectedSigla()).toBe(component.layout.nodes[0].sigla);
  });

  it('debería quitar la selección al seleccionar nuevamente la misma materia', () => {
    const materia = component.materias[0];

    component.selectMateria(materia.sigla);
    component.selectMateria(materia.sigla);

    expect(component.selectedSigla()).toBeNull();
  });

  it('debería limpiar la selección', () => {
    const materia = component.materias[0];

    component.selectMateria(materia.sigla);
    component.clearSelection();

    expect(component.selectedSigla()).toBeNull();
  });

  it('debería aumentar el zoom', () => {
    component.zoomOut();

    component.zoomIn();

    expect(component.zoom()).toBe(100);
  });

  it('debería disminuir el zoom', () => {
    component.zoom.set(80);
    component.zoomOut();

    expect(component.zoom()).toBe(75);
  });

  it('debería restablecer el zoom', () => {
    component.zoom.set(80);

    component.resetZoom();

    expect(component.zoom()).toBe(100);
  });

  it('debería ajustar la malla al viewport y conservar el zoom manual en redimensionamientos', () => {
    const viewport = fixture.nativeElement.querySelector('.tree-viewport') as HTMLDivElement;
    Object.defineProperties(viewport, {
      clientWidth: { configurable: true, value: 1600 },
      clientHeight: { configurable: true, value: 900 },
    });

    component.fitToScreen();

    expect(component.zoom()).toBe(85);
    expect(component.scaledWidth).toBeLessThanOrEqual(1600);
    expect(component.scaledHeight).toBeLessThanOrEqual(900);
    expect(fixture.nativeElement.querySelector('.tree-fit-control')?.getAttribute('aria-label'))
      .toBe(MATERIAS_TREE_MESSAGES.FIT_TO_SCREEN_ARIA_LABEL);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.tree-zoom-value')?.textContent.trim())
      .toBe('85%');

    component.zoomIn();
    const manualZoom = component.zoom();
    Object.defineProperty(viewport, 'clientWidth', { configurable: true, value: 800 });
    component.onWindowResize();

    expect(component.zoom()).toBe(manualZoom);

    Object.defineProperty(viewport, 'clientWidth', { configurable: true, value: 1000 });
    Object.defineProperty(viewport, 'clientHeight', { configurable: true, value: 600 });
    component.fitToScreen();
    expect(component.zoom()).toBe(70);
    expect(component.scaledWidth).toBeGreaterThan(1000);
  });

  it('debería habilitar y deshabilitar los botones en los límites del zoom', () => {
    const zoomOutButton = fixture.nativeElement.querySelector(
      '[aria-label="Alejar árbol"]'
    ) as HTMLButtonElement;
    const zoomInButton = fixture.nativeElement.querySelector(
      '[aria-label="Acercar árbol"]'
    ) as HTMLButtonElement;

    expect(zoomOutButton.disabled).toBe(false);
    expect(zoomInButton.disabled).toBe(true);

    for (let i = 0; i < 10; i++) {
      component.zoomOut();
    }

    fixture.detectChanges();
    expect(component.zoom()).toBe(70);
    expect(zoomOutButton.disabled).toBe(true);
    expect(zoomInButton.disabled).toBe(false);
  });

  it('debería identificar correctamente una materia resaltada', () => {
    const materia = component.layout.nodes[0];

    expect(component.isNodeHighlighted(materia)).toBe(true);
  });

  it('debería identificar las conexiones relacionadas con una materia seleccionada', () => {
    const connection = component.layout.connections[0];

    if (!connection) {
      return;
    }

    component.selectMateria(connection.fromSigla);

    expect(component.isConnectionHighlighted(connection)).toBe(true);
  });

  it('debería devolver la sigla de la materia como identificador', () => {
    const materia = component.layout.nodes[0];

    expect(component.trackBySigla(0, materia)).toBe(materia.sigla);
  });
});