import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';

import { Materia } from '../../../models/materia';
import { ResumenMateria, ResumenMateriaActualizacionResponse } from '../../../models/resumen-materia.model';
import { ApiService } from '../../../services/api';
import { LanguageService } from '../../../services/language.service';
import { ResumenesMateriasAdminComponent } from './resumenes-materias-admin.component';

describe('ResumenesMateriasAdminComponent', () => {
  let fixture: ComponentFixture<ResumenesMateriasAdminComponent>;
  let api: {
    obtenerResumenesMaterias: ReturnType<typeof vi.fn>;
    obtenerMaterias: ReturnType<typeof vi.fn>;
    actualizarResumenesMaterias: ReturnType<typeof vi.fn>;
  };

  const materias: Materia[] = [
    { id: 12, codigo: 'MAT101', nombre: 'Álgebra', carrera: 'Ingeniería', semestre: 1 },
    { id: 13, codigo: 'FIS101', nombre: 'Física', carrera: 'Ingeniería', semestre: 1 },
  ];
  const resumenes: ResumenMateria[] = [
    { materiaId: 12, resumen: 'Operaciones con matrices y vectores.', estadoNuevaActualizacionCalificacion: false },
    { materiaId: 13, resumen: 'Conceptos básicos de movimiento.', estadoNuevaActualizacionCalificacion: true },
  ];
  const resultado: ResumenMateriaActualizacionResponse = {
    materiasPendientes: 2,
    materiasActualizadas: 1,
    materiasSinTextosValidos: 0,
    materiasConError: 1,
    errores: ['Error de prueba'],
  };

  beforeEach(async () => {
    api = {
      obtenerResumenesMaterias: vi.fn(() => of(resumenes)),
      obtenerMaterias: vi.fn(() => of(materias)),
      actualizarResumenesMaterias: vi.fn(() => of(resultado)),
    };
    await TestBed.configureTestingModule({
      imports: [ResumenesMateriasAdminComponent],
      providers: [{ provide: ApiService, useValue: api }],
    }).compileComponents();
    TestBed.inject(LanguageService).setLanguage('es');
    crearComponente();
  });

  afterEach(() => fixture.destroy());

  function crearComponente(): void {
    fixture = TestBed.createComponent(ResumenesMateriasAdminComponent);
    fixture.detectChanges();
    const dialogs = fixture.nativeElement.querySelectorAll('dialog') as NodeListOf<HTMLDialogElement>;
    dialogs.forEach(dialog => {
      dialog.showModal = vi.fn(() => dialog.setAttribute('open', ''));
      dialog.close = vi.fn(() => {
        dialog.removeAttribute('open');
        dialog.dispatchEvent(new Event('close'));
      });
    });
  }

  function abrirConfirmacion(): HTMLDialogElement {
    fixture.nativeElement.querySelector('.resumenes-admin__update').click();
    fixture.detectChanges();
    return fixture.nativeElement.querySelector('.confirmation-dialog');
  }

  it('carga los resúmenes y asocia el nombre de cada materia por su ID', () => {
    const texto = fixture.nativeElement.textContent as string;
    expect(api.obtenerResumenesMaterias).toHaveBeenCalledOnce();
    expect(api.obtenerMaterias).toHaveBeenCalledOnce();
    expect(texto).toContain('2');
    expect(Array.from(fixture.nativeElement.querySelectorAll('.resumenes-admin__stat strong'), (element: Element) => element.textContent?.trim()))
      .toEqual(['2', '1', '1']);
    expect(texto).toContain('Álgebra');
    expect(texto).toContain('Operaciones con matrices y vectores.');
    expect(texto).toContain('Física');
  });

  it('muestra los estados reales true y false y calcula sus contadores', () => {
    const estados = Array.from(fixture.nativeElement.querySelectorAll('.resumenes-admin__status'), (element: Element) => element.textContent?.trim());
    expect(estados).toEqual(['Sin cambios pendientes', 'Cambios pendientes']);
    expect(fixture.componentInstance.cantidadMateriasPendientes).toBe(1);
    expect(fixture.componentInstance.cantidadMateriasSinCambiosPendientes).toBe(1);
  });

  it('tolera respuestas de versiones anteriores sin estado y las excluye de los contadores', () => {
    fixture.destroy();
    api.obtenerResumenesMaterias.mockReturnValue(of([{ materiaId: 12, resumen: 'Resumen sin estado.' }]));
    crearComponente();
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('No disponible');
    expect(texto).toContain('El backend no devolvió el estado de algunas materias');
    expect(fixture.componentInstance.cantidadMateriasPendientes).toBe(0);
    expect(fixture.componentInstance.cantidadMateriasSinCambiosPendientes).toBe(0);
    expect(fixture.nativeElement.querySelector('.resumenes-admin__status--unavailable')).not.toBeNull();
  });

  it('formatea las expresiones matemáticas del resumen sin modificar el texto restante', () => {
    expect(fixture.componentInstance.formatearResumen('Vectores en $R^n$, para n ≥ 1.'))
      .toBe('Vectores en ℝⁿ, para n ≥ 1.');
    expect(fixture.nativeElement.querySelector('td[data-label="Resumen"]')?.textContent)
      .toContain('Operaciones con matrices y vectores.');
  });

  it('abre el detalle de la materia seleccionada con el resumen completo sin hacer otra petición', () => {
    const resumenLargo = 'Conocimientos fundamentales. '.repeat(12);
    fixture.destroy();
    api.obtenerResumenesMaterias.mockReturnValue(of([{ materiaId: 12, resumen: resumenLargo, estadoNuevaActualizacionCalificacion: false }]));
    api.obtenerResumenesMaterias.mockClear();
    crearComponente();

    const boton = fixture.nativeElement.querySelector('.resumenes-admin__detail-button') as HTMLButtonElement;
    boton.click();
    fixture.detectChanges();

    const dialog = fixture.nativeElement.querySelector('.resumenes-admin__detail-dialog') as HTMLDialogElement;
    expect(dialog.open).toBe(true);
    expect(dialog.querySelector('h2')?.textContent).toBe('Álgebra');
    expect(dialog.textContent).toContain(resumenLargo.trim());
    expect(dialog.textContent).toContain('Estado de actualización');
    expect(dialog.textContent).toContain('Sin cambios pendientes');
    expect(api.obtenerResumenesMaterias).toHaveBeenCalledOnce();
    expect(api.actualizarResumenesMaterias).not.toHaveBeenCalled();
  });

  it('cierra el detalle con el botón X y devuelve el foco a Ver detalle', () => {
    const boton = fixture.nativeElement.querySelector('.resumenes-admin__detail-button') as HTMLButtonElement;
    boton.click();
    fixture.detectChanges();
    const dialog = fixture.nativeElement.querySelector('.resumenes-admin__detail-dialog') as HTMLDialogElement;
    dialog.querySelector('.resumenes-admin__detail-close')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(dialog.open).toBe(false);
    expect(fixture.componentInstance.resumenSeleccionado).toBeNull();
    expect(document.activeElement).toBe(boton);
    expect(api.actualizarResumenesMaterias).not.toHaveBeenCalled();
  });

  it('muestra el mensaje de resumen ausente en el modal sin sustituirlo por datos de ejemplo', () => {
    fixture.destroy();
    api.obtenerResumenesMaterias.mockReturnValue(of([{ materiaId: 12, resumen: null, estadoNuevaActualizacionCalificacion: true }]));
    crearComponente();
    fixture.nativeElement.querySelector('.resumenes-admin__detail-button').click();
    fixture.detectChanges();
    const dialog = fixture.nativeElement.querySelector('.resumenes-admin__detail-dialog');
    expect(dialog.textContent).toContain('Sin resumen disponible');
    expect(dialog.textContent).toContain('Cambios pendientes');
    expect(api.actualizarResumenesMaterias).not.toHaveBeenCalled();
  });

  it('muestra el estado vacío cuando el GET no devuelve resúmenes', () => {
    fixture.destroy();
    api.obtenerResumenesMaterias.mockReturnValue(of([]));
    crearComponente();
    expect(fixture.nativeElement.textContent).toContain('No hay resúmenes disponibles.');
    expect(fixture.nativeElement.querySelector('tbody')).toBeNull();
  });

  it('muestra error al fallar la carga inicial', () => {
    fixture.destroy();
    api.obtenerResumenesMaterias.mockReturnValue(throwError(() => new Error('GET falló')));
    crearComponente();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'No se pudieron cargar los resúmenes.'
    );
  });

  it('al cancelar el modal no ejecuta el POST', () => {
    const dialog = abrirConfirmacion();
    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain('Materias pendientes por procesar: 1');
    expect(api.actualizarResumenesMaterias).not.toHaveBeenCalled();
    dialog.querySelector('.confirmation-dialog__cancel')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(api.actualizarResumenesMaterias).not.toHaveBeenCalled();
    expect(dialog.open).toBe(false);
  });

  it('confirma una actualización, muestra el resultado real y vuelve a consultar el GET', () => {
    const dialog = abrirConfirmacion();
    dialog.querySelector('.confirmation-dialog__confirm')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();

    expect(api.actualizarResumenesMaterias).toHaveBeenCalledOnce();
    expect(api.obtenerResumenesMaterias).toHaveBeenCalledTimes(2);
    expect(fixture.nativeElement.textContent).toContain('Materias actualizadas');
    expect(fixture.nativeElement.textContent).toContain('Procesadas sin textos válidos');
    expect(fixture.nativeElement.textContent).toContain('Error de prueba');
  });

  it('deshabilita la actualización y evita un segundo POST mientras procesa', () => {
    fixture.destroy();
    const respuesta = new Subject<ResumenMateriaActualizacionResponse>();
    api.actualizarResumenesMaterias.mockReturnValue(respuesta);
    crearComponente();
    const dialog = abrirConfirmacion();
    dialog.querySelector('.confirmation-dialog__confirm')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.resumenes-admin__update').disabled).toBe(true);
    fixture.componentInstance.confirmarActualizacion();
    expect(api.actualizarResumenesMaterias).toHaveBeenCalledOnce();

    respuesta.next(resultado);
    respuesta.complete();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.resumenes-admin__update').disabled).toBe(false);
  });

  it('muestra el error del POST sin ocultar los resúmenes cargados', () => {
    api.actualizarResumenesMaterias.mockReturnValue(throwError(() => new Error('POST falló')));
    const dialog = abrirConfirmacion();
    dialog.querySelector('.confirmation-dialog__confirm')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'No se pudieron actualizar los resúmenes.'
    );
    expect(fixture.nativeElement.textContent).toContain('Operaciones con matrices y vectores.');
  });

  it('traduce la vista y el modal al cambiar a inglés', () => {
    TestBed.inject(LanguageService).setLanguage('en');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('AI-generated summaries');
    expect(fixture.nativeElement.textContent).toContain('Update summaries with AI');
    expect(fixture.nativeElement.textContent).toContain('View details');
    fixture.nativeElement.querySelector('.resumenes-admin__detail-button').click();
    fixture.detectChanges();
    const detail = fixture.nativeElement.querySelector('.resumenes-admin__detail-dialog');
    expect(detail.textContent).toContain('Recommended prior knowledge');
    expect(detail.querySelector('.resumenes-admin__detail-close')?.getAttribute('aria-label'))
      .toBe('Close summary details');
    detail.querySelector('.resumenes-admin__detail-close')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    fixture.detectChanges();
    const dialog = abrirConfirmacion();
    expect(dialog.textContent).toContain('Continue?');
  });
});
