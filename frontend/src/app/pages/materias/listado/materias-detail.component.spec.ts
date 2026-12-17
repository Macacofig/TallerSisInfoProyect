import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { Materia } from '../../../models/materia';
import { ResumenMateria } from '../../../models/resumen-materia.model';
import { APP_CONFIG } from '../../../config/app-config';
import { DEMO_MATERIAS } from '../../../data/demo-materias';
import { MESSAGES } from '../../../strings/materias/materias.messages';
import { MESSAGES_EN } from '../../../strings/materias/materias-ingles.messages';
import { codificarId } from '../../../utils/url-id.utils';
import { LanguageService } from '../../../services/language.service';
import { MateriasComponent } from './materias.component';

describe('HU-04: visualizar información de una materia', () => {
  let fixture: ComponentFixture<MateriasComponent>;
  let http: HttpTestingController;
  let dialogo: HTMLDialogElement;
  const endpoint = 'https://tallersisinfoproyect.onrender.com/api/materias';
  const carrerasEndpoint = `${endpoint}/carreras`;
  const promediosEndpoint = `${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.CALIFICACION_MATERIA_PROMEDIOS}`;
  const resumenesEndpoint = `${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.RESUMENES_MATERIAS}`;
  const config = APP_CONFIG as { DEMO_MODE: boolean };
  const originalDemoMode = config.DEMO_MODE;
  const materia: Materia = {
    id: 11, codigo: 'INF-101', nombre: 'Programación I',
    carrera: 'Ingeniería de Sistemas', semestre: 1,
    descripcion: 'Introducción a los algoritmos.\nResolución de problemas con programas sencillos.',
    conocimientosPreviosRecomendados: 'Lógica básica y operaciones matemáticas elementales.',
    conocimientosPrevios: { valor: 6.2, total: 10 }
  };

  beforeEach(async () => {
    config.DEMO_MODE = false;
    await TestBed.configureTestingModule({
      imports: [MateriasComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    }).compileComponents();
    TestBed.inject(LanguageService).setLanguage('es');
    fixture = TestBed.createComponent(MateriasComponent);
    http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(carrerasEndpoint).flush(['Ingeniería de Sistemas', 'Ingeniería Civil']);
    http.expectOne(promediosEndpoint).flush([]);
    dialogo = fixture.nativeElement.querySelector('dialog');
    // jsdom no implementa la apertura modal ni el cierre nativo con Escape.
    dialogo.showModal = vi.fn();
    dialogo.close = vi.fn(() => dialogo.dispatchEvent(new Event('close')));
  });

  afterEach(() => {
    fixture.destroy();
    http.verify();
    config.DEMO_MODE = originalDemoMode;
  });

  function abrir(indice = 0, resumenes: ResumenMateria[] = []): HTMLButtonElement {
    const boton: HTMLButtonElement = fixture.nativeElement.querySelectorAll('.materia-card__informacion')[indice];
    boton.click();
    fixture.detectChanges();
    const peticion = http.expectOne(resumenesEndpoint);
    expect(peticion.request.method).toBe('GET');
    peticion.flush(resumenes);
    fixture.detectChanges();
    return boton;
  }

  function responder(materias: Materia[]): void {
    http.expectOne(endpoint).flush(materias);
    fixture.detectChanges();
  }

  it('abre la información de la materia elegida con una etiqueta accesible y sin confundir descripción con prerrequisitos', () => {
    responder([{
      id: 25, codigo: 'MAT-102', nombre: 'Matemática II', carrera: 'Ingeniería Civil', semestre: 2
    }, materia]);
    const boton = abrir(1, [{ materiaId: materia.id, resumen: 'Lógica y vectores en $R^n$.', estadoNuevaActualizacionCalificacion: false }]);
    expect(boton.getAttribute('aria-haspopup')).toBe('dialog');
    expect(boton.getAttribute('aria-label')).toBe(`${MESSAGES.INFORMATION_BUTTON}: ${materia.nombre}`);
    expect(dialogo.showModal).toHaveBeenCalledOnce();
    expect(dialogo.getAttribute('aria-labelledby')).toBe('titulo-detalle');
    expect(dialogo.querySelector('h2')?.textContent).toBe(materia.nombre);
    expect(dialogo.textContent).toContain(materia.codigo);
    expect(dialogo.textContent).toContain(materia.carrera);
    const semestre = Array.from(dialogo.querySelectorAll('dl div'))
      .find(fila => fila.querySelector('dt')?.textContent === 'Semestre sugerido');
    expect(semestre?.querySelector('dd')?.textContent).toBe('1');
    const prerrequisitos = dialogo.querySelector('[aria-labelledby="prerrequisitos-detalle"]');
    expect(prerrequisitos?.querySelector('h3')?.textContent).toBe('Prerrequisitos');
    expect(prerrequisitos?.querySelector('p')?.textContent).toBe(MESSAGES.MODAL_INFORMATION_UNAVAILABLE);
    expect(dialogo.textContent).not.toContain(materia.descripcion!);
    const recomendaciones = dialogo.querySelector('[aria-labelledby="conocimientos-detalle"]');
    expect(recomendaciones?.textContent).toContain('Lógica y vectores en ℝⁿ.');
    expect(recomendaciones?.textContent).not.toContain('6.2');
    expect(dialogo.textContent).not.toContain('MAT-102');
    TestBed.inject(LanguageService).setLanguage('en');
    fixture.detectChanges();
    expect(recomendaciones?.querySelector('h3')?.textContent)
      .toBe(MESSAGES_EN.MODAL_RECOMMENDED_PREREQUISITES_LABEL);
    expect(recomendaciones?.textContent).toContain('Lógica y vectores en ℝⁿ.');
    TestBed.inject(LanguageService).setLanguage('es');
    fixture.detectChanges();
    http.expectNone(() => true);
  });

  it('formatea expresiones matemáticas del backend en el modal de Materias', () => {
    responder([materia]);
    abrir(0, [{ materiaId: materia.id, resumen: 'Vectores en $R^n$ y $\\mathbb{Q}^{m+1}$.', estadoNuevaActualizacionCalificacion: false }]);
    const recomendaciones = dialogo.querySelector('[aria-labelledby="conocimientos-detalle"]');
    expect(recomendaciones?.textContent).toContain('Vectores en ℝⁿ y ℚᵐ⁺¹.');
  });

  it('muestra la carga y el error del endpoint con textos en el idioma actual', () => {
    responder([materia]);
    fixture.nativeElement.querySelector('.materia-card__informacion').click();
    fixture.detectChanges();
    const seccion = () => dialogo.querySelector('[aria-labelledby="conocimientos-detalle"]')!;
    expect(seccion().querySelector('[role="status"]')?.textContent)
      .toBe(MESSAGES.MODAL_RECOMMENDED_PREREQUISITES_LOADING);

    http.expectOne(resumenesEndpoint).flush('Error', {
      status: 503,
      statusText: 'Unavailable'
    });
    fixture.detectChanges();
    expect(seccion().querySelector('[role="alert"]')?.textContent)
      .toBe(MESSAGES.MODAL_RECOMMENDED_PREREQUISITES_ERROR);

    TestBed.inject(LanguageService).setLanguage('en');
    fixture.detectChanges();
    expect(seccion().querySelector('[role="alert"]')?.textContent)
      .toBe(MESSAGES_EN.MODAL_RECOMMENDED_PREREQUISITES_ERROR);
  });

  it('consulta de nuevo al abrir para mostrar el último resumen persistido', () => {
    responder([materia]);
    abrir(0, [{ materiaId: materia.id, resumen: 'Resumen anterior.', estadoNuevaActualizacionCalificacion: true }]);
    expect(dialogo.textContent).toContain('Resumen anterior.');

    dialogo.close();
    fixture.detectChanges();
    abrir(0, [{ materiaId: materia.id, resumen: 'Resumen actualizado.', estadoNuevaActualizacionCalificacion: false }]);
    expect(dialogo.textContent).toContain('Resumen actualizado.');
    expect(dialogo.textContent).not.toContain('Resumen anterior.');
  });

  it('translates a subject by API code in the list and detail, then restores Spanish', () => {
    const materiaApi: Materia = {
      id: 123,
      codigo: 'MAT-123',
      nombre: 'Álgebra lineal',
      carrera: 'Ingeniería Civil',
      semestre: 1
    };
    responder([materiaApi]);
    abrir();

    expect(fixture.nativeElement.querySelector('.materia-card h2')?.textContent)
      .toContain('Álgebra lineal');
    expect(dialogo.querySelector('h2')?.textContent).toBe('Álgebra lineal');

    fixture.debugElement.injector.get(LanguageService).setLanguage('en');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.materia-card h2')?.textContent)
      .toContain('Linear Algebra');
    expect(dialogo.querySelector('h2')?.textContent).toBe('Linear Algebra');

    fixture.debugElement.injector.get(LanguageService).setLanguage('es');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.materia-card h2')?.textContent)
      .toContain('Álgebra lineal');
    expect(dialogo.querySelector('h2')?.textContent).toBe('Álgebra lineal');
  });

  it('muestra múltiples prerequisitos traducidos, conserva códigos y actualiza el idioma sin consultar la API', () => {
    responder([{ ...materia, prerequisitos: ['sis-111', 'mat-123', 'codigo-desconocido'] }]);
    abrir();
    const seccion = () => dialogo.querySelector('[aria-labelledby="prerrequisitos-detalle"]')!;
    expect(seccion().querySelectorAll('p')).toHaveLength(3);
    expect(seccion().textContent).toContain(`sis-111 — ${MESSAGES.SUBJECT_NAMES['SIS-111']}`);
    expect(seccion().textContent).toContain(`mat-123 — ${MESSAGES.SUBJECT_NAMES['MAT-123']}`);
    expect(seccion().querySelectorAll('p')[2].textContent).toBe('codigo-desconocido');

    TestBed.inject(LanguageService).setLanguage('en');
    fixture.detectChanges();
    expect(seccion().querySelector('h3')?.textContent).toBe('Prerequisites');
    expect(seccion().textContent).toContain(`sis-111 — ${MESSAGES_EN.SUBJECT_NAMES['SIS-111']}`);
    expect(seccion().textContent).toContain(`mat-123 — ${MESSAGES_EN.SUBJECT_NAMES['MAT-123']}`);

    TestBed.inject(LanguageService).setLanguage('es');
    fixture.detectChanges();
    expect(seccion().textContent).toContain(`sis-111 — ${MESSAGES.SUBJECT_NAMES['SIS-111']}`);
    http.expectNone(() => true);
  });

  it('distingue lista vacía de campo ausente y limpia prerequisitos al cambiar de materia', () => {
    responder([
      { ...materia, prerequisitos: ['sis-111', 'mat-123'] },
      { ...materia, id: 12, codigo: 'VACIA', prerequisitos: [] },
      { ...materia, id: 13, codigo: 'AUSENTE' }
    ]);
    abrir();
    dialogo.close();
    fixture.detectChanges();
    abrir(1);
    const seccion = () => dialogo.querySelector('[aria-labelledby="prerrequisitos-detalle"]')!;
    expect(seccion().querySelector('p')?.textContent).toBe('Sin prerequisitos');
    expect(seccion().textContent).not.toContain('sis-111');
    expect(seccion().textContent).not.toContain('mat-123');

    TestBed.inject(LanguageService).setLanguage('en');
    fixture.detectChanges();
    expect(seccion().querySelector('p')?.textContent).toBe('No prerequisites');
    dialogo.close();
    fixture.detectChanges();
    abrir(2);
    expect(seccion().querySelector('p')?.textContent).toBe(MESSAGES_EN.MODAL_INFORMATION_UNAVAILABLE);
    TestBed.inject(LanguageService).setLanguage('es');
    fixture.detectChanges();
    expect(seccion().querySelector('p')?.textContent).toBe('Información no disponible');
  });

  it('Explorar materia navega con el id de la tarjeta seleccionada sin abrir el modal', () => {
    responder([materia, {
      id: 25, codigo: 'MAT-102', nombre: 'Matemática II', carrera: 'Ingeniería Civil', semestre: 2
    }]);
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const botones: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll('.materia-card .materia-button');
    botones[1].click();
    expect(navegar).toHaveBeenCalledExactlyOnceWith(['/materias', codificarId(25)]);
    expect(botones[1].hasAttribute('aria-haspopup')).toBe(false);
    expect(dialogo.showModal).not.toHaveBeenCalled();
    expect(fixture.componentInstance.materiaSeleccionada()).toBeNull();
    http.expectNone(() => true);
  });

  it('conserva el acceso a calificaciones desde el modal usando la materia seleccionada', () => {
    responder([materia]);
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    abrir();
    dialogo.querySelector<HTMLButtonElement>('.materia-button')!.click();
    expect(dialogo.close).toHaveBeenCalledOnce();
    expect(navegar).toHaveBeenCalledExactlyOnceWith(['/materias', codificarId(materia.id)]);
  });

  it.each([undefined, null, '', '   '])('informa cuando faltan textos (%s), sin usar la puntuación como recomendación', valor => {
    responder([{ ...materia, descripcion: valor, conocimientosPreviosRecomendados: valor }]);
    abrir();
    const secciones = dialogo.querySelectorAll('.materia-detalle__seccion p');
    expect(Array.from(secciones, seccion => seccion.textContent)).toEqual([
      MESSAGES.MODAL_INFORMATION_UNAVAILABLE, MESSAGES.MODAL_INFORMATION_UNAVAILABLE
    ]);
    expect(dialogo.textContent).toContain('6.2/10');
  });

  it('vuelve al catálogo conservando nombre, carrera, resultados y foco sin repetir la consulta', () => {
    responder([materia]);
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input[type="search"]');
    input.value = 'Programación';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    const carrera: HTMLSelectElement = fixture.nativeElement.querySelector('#filtrar-carrera');
    carrera.value = materia.carrera;
    carrera.dispatchEvent(new Event('change', { bubbles: true }));
    http.expectOne(req => req.url === endpoint && req.params.get('nombre') === 'Programación' &&
      req.params.get('carrera') === materia.carrera).flush([materia]);
    fixture.detectChanges();
    const tarjeta = fixture.nativeElement.querySelector('.materia-card');
    const boton = abrir();
    const cerrar = dialogo.querySelector<HTMLButtonElement>('.materia-detalle__cerrar')!;
    expect(cerrar.getAttribute('aria-label')).toBe(MESSAGES.CLOSE_INFORMATION_BUTTON);
    expect(dialogo.textContent).not.toContain('Volver al catálogo');
    cerrar.click();
    fixture.detectChanges();
    expect(dialogo.close).toHaveBeenCalledOnce();
    expect(fixture.componentInstance.materiaSeleccionada()).toBeNull();
    expect(input.value).toBe('Programación');
    expect(carrera.value).toBe(materia.carrera);
    expect(fixture.nativeElement.querySelector('.materia-card')).toBe(tarjeta);
    expect(document.activeElement).toBe(boton);
    http.expectNone(() => true);
  });

  it('limpia el detalle al recibir el cierre nativo y abre otra materia sin información anterior', () => {
    responder([materia, {
      id: 25, codigo: 'MAT-102', nombre: 'Matemática II', carrera: 'Ingeniería Civil', semestre: 2
    }]);
    const boton = abrir();
    dialogo.dispatchEvent(new Event('close'));
    fixture.detectChanges();
    expect(fixture.componentInstance.materiaSeleccionada()).toBeNull();
    expect(document.activeElement).toBe(boton);
    abrir(1);
    expect(dialogo.querySelector('h2')?.textContent).toBe('Matemática II');
    expect(dialogo.textContent).not.toContain(materia.descripcion!);
    expect(dialogo.textContent).not.toContain(materia.conocimientosPreviosRecomendados!);
    expect(dialogo.textContent).toContain(MESSAGES.MODAL_INFORMATION_UNAVAILABLE);
  });

  it('muestra ejemplos completos identificados como demo solo cuando está activo ese modo', () => {
    config.DEMO_MODE = true;
    responder([]);
    abrir();
    expect(dialogo.querySelector('.materias-page__demo')?.textContent).toBe(MESSAGES.DEMO_NOTICE);
    expect(dialogo.textContent).not.toContain(DEMO_MATERIAS[0].descripcion!);
    expect(dialogo.querySelector('[aria-labelledby="prerrequisitos-detalle"] p')?.textContent)
      .toBe(MESSAGES.MODAL_INFORMATION_UNAVAILABLE);
    expect(dialogo.textContent).toContain(MESSAGES.MODAL_INFORMATION_UNAVAILABLE);
    dialogo.querySelector('button')!.click();
    fixture.componentInstance.cargarMaterias();
    responder([{ ...materia, descripcion: undefined, conocimientosPreviosRecomendados: undefined }]);
    abrir();
    expect(dialogo.querySelector('.materias-page__demo')).toBeNull();
    expect(dialogo.textContent).toContain(MESSAGES.MODAL_INFORMATION_UNAVAILABLE);
    expect(dialogo.textContent).not.toContain(DEMO_MATERIAS[0].descripcion!);
  });
});
