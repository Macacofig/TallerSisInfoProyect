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
    disponibles = materias,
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
  });
});
