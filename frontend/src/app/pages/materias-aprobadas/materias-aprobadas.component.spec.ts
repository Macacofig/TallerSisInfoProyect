import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { APP_CONFIG } from '../../config/app-config';
import { LoginResponse } from '../../models/login';
import { AuthService } from '../../services/auth.service';
import { LanguageService } from '../../services/language.service';
import { MateriasAprobadasComponent } from './materias-aprobadas.component';

describe('MateriasAprobadasComponent', () => {
  let fixture: ComponentFixture<MateriasAprobadasComponent>;
  let http: HttpTestingController;
  let auth: AuthService;
  let language: LanguageService;
  const materiasUrl = `${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.MATERIAS}`;
  const aprobadasUrl = `${APP_CONFIG.API.BASE_URL}/estudiantes/41/materias-aprobadas`;
  const carrera = 'Ingeniería de Sistemas';
  const materias = [
    { id: 1, codigo: 'SIS-111', nombre: 'Fundamentos de Programación', carrera, semestre: 1, prerequisitos: [] },
    { id: 2, codigo: 'MAT-102', nombre: 'Matemática Aplicada', carrera, semestre: 2, prerequisitos: [] },
  ];

  function usuario(): LoginResponse {
    const payload = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 }));
    return {
      id: 41,
      nombre: 'Estudiante',
      carrera,
      correoElectronico: 'estudiante@test.invalid',
      telefono: '71234567',
      accessToken: `header.${payload}.signature`
    };
  }

  async function cargarMaterias(
    aprobadas: string[] = ['SIS-111'],
    disponibles: unknown[] = materias,
    materiasDisponibles: unknown[] = []
  ): Promise<void> {
    const consultaMaterias = http.expectOne(materiasUrl);
    expect(consultaMaterias.request.params.has('carrera')).toBe(false);
    const consultaAprobadas = http.expectOne(aprobadasUrl);
    expect(consultaAprobadas.request.method).toBe('GET');
    consultaMaterias.flush(disponibles);
    consultaAprobadas.flush({ materiasAprobadas: aprobadas, materiasDisponibles });
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeEach(async () => {
    localStorage.removeItem('usuario');
    await TestBed.configureTestingModule({
      imports: [MateriasAprobadasComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    language = TestBed.inject(LanguageService);
    language.setLanguage('es');
    auth.guardarUsuario(usuario());
    fixture = TestBed.createComponent(MateriasAprobadasComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    fixture.destroy();
    auth.cerrarSesion();
    http.verify();
  });

  it('keeps subject row skeletons until both catalogue and approved states arrive', async () => {
    expect(fixture.nativeElement.querySelector('[data-skeleton="rows"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.materias-aprobadas__notice')).toBeNull();
    http.expectOne(materiasUrl).flush(materias); await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[data-skeleton="rows"]')).not.toBeNull();
    http.expectOne(aprobadasUrl).flush({ materiasAprobadas: ['SIS-111'] }); await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[data-skeleton]')).toBeNull();
    expect(fixture.nativeElement.querySelectorAll('.materias-aprobadas__item')).toHaveLength(2);
  });

  it('usa la malla completa, envía solo altas, elimina bajas y reconcilia tras releer', async () => {
    const mallaCompleta = [
      ...materias,
      { id: 3, codigo: 'MED-101', nombre: 'Materia de otra carrera', carrera: 'Medicina', semestre: 1, prerequisitos: [] }
    ];
    await cargarMaterias(['SIS-111'], mallaCompleta, [
      { codigo: 'NO-USAR-001', nombre: 'Materia parcial', semestre: 1 }
    ]);
    const pantalla = fixture.nativeElement as HTMLElement;
    expect(pantalla.querySelector('h1')?.textContent).toBe('Mis materias');
    expect(pantalla.textContent).toContain(`1 de 2 materias de ${carrera} marcadas como cursadas.`);
    expect(pantalla.querySelectorAll('.materias-aprobadas__item')).toHaveLength(2);
    expect(pantalla.textContent).not.toContain('Materia de otra carrera');
    const guardar = pantalla.querySelector('.materias-aprobadas__save') as HTMLButtonElement;
    expect(guardar.disabled).toBe(true);

    const materiaPendiente = pantalla.querySelector(
      '.materias-aprobadas__item[data-codigo="MAT-102"]'
    ) as HTMLButtonElement;
    materiaPendiente.click();
    (pantalla.querySelector('.materias-aprobadas__item[data-codigo="SIS-111"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(materiaPendiente.isConnected).toBe(false);
    expect(pantalla.textContent).not.toContain('Materia parcial');
    expect(pantalla.querySelector('.materias-aprobadas__item[data-codigo="MAT-102"]')?.getAttribute('aria-pressed'))
      .toBe('true');
    expect(pantalla.querySelector('.materias-aprobadas__footer [role="status"]')?.textContent)
      .toContain('cambios sin guardar');
    expect(guardar.disabled).toBe(false);

    guardar.click();
    const solicitudGuardar = http.expectOne(aprobadasUrl);
    expect(solicitudGuardar.request.method).toBe('PUT');
    expect(solicitudGuardar.request.body).toEqual({ materias: ['MAT-102'] });
    expect(solicitudGuardar.request.headers.get('Authorization'))
      .toBe(auth.obtenerHeadersAutenticacion().get('Authorization'));
    solicitudGuardar.flush({ materiasAprobadas: ['MAT-102'] });
    const solicitudEliminar = http.expectOne(`${aprobadasUrl}/SIS-111`);
    expect(solicitudEliminar.request.method).toBe('DELETE');
    expect(solicitudEliminar.request.headers.get('Authorization'))
      .toBe(auth.obtenerHeadersAutenticacion().get('Authorization'));
    solicitudEliminar.flush({ materiasAprobadas: [] });
    http.expectOne(aprobadasUrl).flush({ materiasAprobadas: ['MAT-102'] });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(guardar.disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('.materias-aprobadas__footer [role="status"]')?.textContent)
      .toContain('están guardadas');
    expect(fixture.nativeElement.querySelector('.materias-aprobadas__item[data-codigo="MAT-102"]')?.getAttribute('aria-pressed'))
      .toBe('true');
    expect(fixture.nativeElement.querySelector('.materias-aprobadas__item[data-codigo="SIS-111"]')?.getAttribute('aria-pressed'))
      .toBe('false');

    fixture.destroy();
    fixture = TestBed.createComponent(MateriasAprobadasComponent);
    fixture.detectChanges();
    await cargarMaterias(['MAT-102']);
    expect(fixture.nativeElement.querySelector('.materias-aprobadas__item[data-codigo="MAT-102"]')?.getAttribute('aria-pressed'))
      .toBe('true');
    expect(fixture.nativeElement.querySelector('.materias-aprobadas__item[data-codigo="SIS-111"]')?.getAttribute('aria-pressed'))
      .toBe('false');
  });

  it('presenta los dos listados vacíos sin crear materias ficticias', async () => {
    await cargarMaterias([], []);

    expect(fixture.nativeElement.textContent).toContain('No tienes materias por cursar.');
    expect(fixture.nativeElement.textContent).toContain('Aún no has marcado materias como cursadas.');
    expect(fixture.nativeElement.querySelectorAll('.materias-aprobadas__item')).toHaveLength(0);
    expect((fixture.nativeElement.querySelector('.materias-aprobadas__save') as HTMLButtonElement).disabled)
      .toBe(true);
  });

  it('ordena, pagina y filtra las materias por nombre, semestre y disponibilidad', async () => {
    const catalogo = [
      { id: 1, codigo: 'SIS-101', nombre: 'Materia tres', carrera, semestre: 3, prerequisitos: [] },
      { id: 2, codigo: 'SIS-102', nombre: 'Materia uno', carrera, semestre: 1, prerequisitos: [] },
      { id: 3, codigo: 'SIS-103', nombre: 'Materia dos', carrera, semestre: 2, prerequisitos: [] },
      { id: 4, codigo: 'SIS-104', nombre: 'Materia cuatro', carrera, semestre: 1, prerequisitos: [] },
      { id: 5, codigo: 'SIS-105', nombre: 'Materia cinco', carrera, semestre: 2, prerequisitos: [] },
      { id: 6, codigo: 'SIS-106', nombre: 'Materia seis', carrera, semestre: 3, prerequisitos: [] },
      { id: 7, codigo: 'SIS-107', nombre: 'Materia siete', carrera, semestre: 1, prerequisitos: [] },
      { id: 8, codigo: 'SIS-108', nombre: 'Materia ocho', carrera, semestre: 2, prerequisitos: ['SIS-102'] },
      { id: 9, codigo: 'SIS-109', nombre: 'Álgebra Lineal', carrera, semestre: 3, prerequisitos: [] }
    ];
    await cargarMaterias([], catalogo);

    const pantalla = fixture.nativeElement as HTMLElement;
    expect(pantalla.querySelector('.materias-aprobadas__clear-filters')).toBeNull();
    const codigosVisibles = () =>
      Array.from(pantalla.querySelectorAll('.materias-aprobadas__item'))
        .map(boton => boton.getAttribute('data-codigo'));
    expect(codigosVisibles()).toEqual([
      'SIS-102', 'SIS-104', 'SIS-107', 'SIS-103', 'SIS-105', 'SIS-108', 'SIS-101'
    ]);

    const botonesPagina = pantalla.querySelectorAll('.materias-aprobadas__page-button');
    (botonesPagina[1] as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(codigosVisibles()).toEqual(['SIS-106', 'SIS-109']);
    expect(pantalla.querySelector('.materias-aprobadas__pagination')?.textContent)
      .toContain('Página 2 de 2');

    const busqueda = pantalla.querySelector('input[type="search"]') as HTMLInputElement;
    busqueda.value = 'ALGEBRA';
    busqueda.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(codigosVisibles()).toEqual(['SIS-109']);
    expect(pantalla.querySelector('.materias-aprobadas__clear-filters')).not.toBeNull();
    expect(pantalla.querySelector('.materias-aprobadas__pagination')?.textContent)
      .toContain('Página 1 de 1');

    (pantalla.querySelector('.materias-aprobadas__clear-filters') as HTMLButtonElement).click();
    const semestre = pantalla.querySelector('select') as HTMLSelectElement;
    semestre.value = '2';
    semestre.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(codigosVisibles()).toEqual(['SIS-103', 'SIS-105', 'SIS-108']);

    (pantalla.querySelector('.materias-aprobadas__filter-check input') as HTMLInputElement).click();
    fixture.detectChanges();
    expect(codigosVisibles()).toEqual(['SIS-103', 'SIS-105']);

    busqueda.value = 'sin coincidencia';
    busqueda.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(pantalla.textContent).toContain('No hay materias que coincidan con los filtros.');
  });

  it('bloquea materias con prerrequisitos pendientes y considera cambios sin guardar', async () => {
    const catalogo = [
      { id: 1, codigo: 'SIS-111', nombre: 'Fundamentos', carrera, semestre: 1, prerequisitos: [] },
      { id: 2, codigo: 'SIS-112', nombre: 'Programación', carrera, semestre: 2, prerequisitos: ['SIS-111'] },
      { id: 3, codigo: 'SIS-113', nombre: 'Programación avanzada', carrera, semestre: 3, prerequisitos: ['SIS-112'] }
    ];
    await cargarMaterias([], catalogo);

    const pantalla = fixture.nativeElement as HTMLElement;
    (pantalla.querySelector('.materias-aprobadas__item[data-codigo="SIS-112"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    const bloqueada = pantalla.querySelector(
      '.materias-aprobadas__item[data-codigo="SIS-112"]'
    ) as HTMLButtonElement;
    expect(bloqueada.classList.contains('materias-aprobadas__item--blocked')).toBe(true);
    expect(bloqueada.textContent?.replace(/\s+/g, ' ')).toContain('Requiere: Fundamentos');
    expect(bloqueada.querySelector('.materias-aprobadas__requirements svg')).not.toBeNull();
    expect(pantalla.querySelector('[role="dialog"]')?.textContent)
      .toContain('SIS-111 — Fundamentos');
    language.setLanguage('en');
    fixture.detectChanges();
    expect(pantalla.querySelector('[role="dialog"] h2')?.textContent)
      .toContain('You cannot mark this subject yet');
    language.setLanguage('es');
    fixture.detectChanges();
    expect(pantalla.querySelector('.materias-aprobadas__item[data-codigo="SIS-112"]'))
      .not.toBeNull();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(pantalla.querySelector('[role="dialog"]')).toBeNull();

    (pantalla.querySelector('.materias-aprobadas__item[data-codigo="SIS-111"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    (pantalla.querySelector('.materias-aprobadas__item[data-codigo="SIS-112"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(pantalla.querySelector('.materias-aprobadas__item[data-codigo="SIS-112"]')?.getAttribute('aria-pressed'))
      .toBe('true');
  });

  it('permite devolver una materia aunque una dependiente esté cursada sin guardar', async () => {
    const catalogo = [
      { id: 1, codigo: 'SIS-111', nombre: 'Fundamentos', carrera, semestre: 1, prerequisitos: [] },
      { id: 2, codigo: 'SIS-112', nombre: 'Programación', carrera, semestre: 2, prerequisitos: ['SIS-111'] }
    ];
    await cargarMaterias(['SIS-111'], catalogo);

    const pantalla = fixture.nativeElement as HTMLElement;
    (pantalla.querySelector('.materias-aprobadas__item[data-codigo="SIS-112"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    (
      pantalla.querySelector(
        'section[aria-labelledby="materias-cursadas-title"] .materias-aprobadas__item[data-codigo="SIS-111"]'
      ) as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    expect(pantalla.querySelector('[role="dialog"]')).toBeNull();
    expect(pantalla.querySelector(
      'section[aria-labelledby="materias-pendientes-title"] .materias-aprobadas__item[data-codigo="SIS-111"]'
    )?.getAttribute('aria-pressed')).toBe('false');
    expect(pantalla.querySelector(
      'section[aria-labelledby="materias-cursadas-title"] .materias-aprobadas__item[data-codigo="SIS-112"]'
    )?.getAttribute('aria-pressed')).toBe('true');
  });

  it('muestra errores de carga y permite volver a consultar', async () => {
    const consultaMaterias = http.expectOne(materiasUrl);
    const consultaAprobadas = http.expectOne(aprobadasUrl);
    consultaMaterias.flush([], { status: 500, statusText: 'Error' });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('No se pudieron cargar tus materias');
    expect(consultaAprobadas.cancelled).toBe(true);

    (fixture.nativeElement.querySelector('.materias-aprobadas__retry') as HTMLButtonElement).click();
    await fixture.whenStable();
    await cargarMaterias([], []);
    expect(fixture.nativeElement.textContent).toContain('No tienes materias por cursar.');
  });

  it('muestra el error de guardado y reconcilia los datos desde el GET', async () => {
    await cargarMaterias();
    (fixture.nativeElement.querySelector('.materias-aprobadas__item[data-codigo="MAT-102"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.materias-aprobadas__save') as HTMLButtonElement).click();

    http.expectOne(aprobadasUrl).flush('No se pudo aplicar el cambio', {
      status: 500,
      statusText: 'Error'
    });
    http.expectOne(aprobadasUrl).flush({ materiasAprobadas: ['SIS-111'] });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent)
      .toContain('No se pudo aplicar el cambio');
    expect(fixture.nativeElement.querySelector('.materias-aprobadas__item[data-codigo="MAT-102"]')?.getAttribute('aria-pressed'))
      .toBe('false');
    expect((fixture.nativeElement.querySelector('.materias-aprobadas__save') as HTMLButtonElement).disabled)
      .toBe(true);
  });

  it('cambia textos al inglés y mantiene los datos de las materias', async () => {
    await cargarMaterias();
    language.setLanguage('en');
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('h1')?.textContent).toBe('My subjects');
    expect(fixture.nativeElement.textContent).toContain('1 of 2 subjects in');
    expect(fixture.nativeElement.textContent).toContain(materias[0].nombre);
    expect(fixture.nativeElement.textContent).toContain(materias[1].nombre);
    expect(fixture.nativeElement.textContent).toContain('Search');
    expect(fixture.nativeElement.textContent).toContain('Available only');
    const busqueda = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
    busqueda.value = 'math';
    busqueda.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Clear filters');
  });
});
