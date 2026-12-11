import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest
} from '@angular/common/http/testing';
import { vi } from 'vitest';

import { HorariosComponent } from './horarios.component';
import { MateriaHorario } from '../../data/horarios.data';
import { HORARIOS_MESSAGES } from '../../strings/horarios/horarios.messages';
import { HORARIOS_MESSAGES as HORARIOS_MESSAGES_EN } from '../../strings/horarios/horarios-ingles.messages';
import { LanguageService } from '../../services/language.service';
import { AuthService } from '../../services/auth.service';
import {
  HorarioMateriaRequest,
  HorarioNormalizacionResponse
} from '../../models/horario';

const URL_OBTENER_DATOS = '/horarios/obtenerDatos';

function expectObtenerDatos(http: HttpTestingController): TestRequest {
  return http.expectOne(
    request => request.url.includes(URL_OBTENER_DATOS)
  );
}

function crearCruda(
  overrides: Partial<HorarioMateriaRequest> = {}
): HorarioMateriaRequest {
  return {
    siglaMateria: 'INF-101',
    nombreMateria: 'Programación I',
    paralelo: 1,
    horarios: [
      { docenteNombre: 'Ana Torres', dia: 1, horas: '08:00 - 10:00' }
    ],
    ...overrides
  };
}

function respuestaEjemplo(): HorarioNormalizacionResponse {
  return {
    sessionId: 'sesion-1',
    materias: [
      {
        idMateria: 2,
        NombreMateria: 'Estructuras de Datos',
        Ofertas: [
          {
            idDocente: 3,
            Docente: 'Luis Vega',
            Paralelo: 1,
            Horarios: [{ Dia: 'Martes', Horas: '09:30 - 10:45' }]
          }
        ]
      },
      {
        idMateria: 1,
        NombreMateria: 'Programación I',
        Ofertas: [
          {
            idDocente: 1,
            Docente: 'Ana Torres',
            Paralelo: 1,
            Horarios: [
              { Dia: 'Lunes', Horas: '08:00 - 10:00' },
              { Dia: 'Miércoles', Horas: '08:00 - 10:00' }
            ]
          },
          {
            idDocente: 2,
            Docente: 'Pedro Salas',
            Paralelo: 2,
            Horarios: [
              { Dia: 'Martes', Horas: '14:00 - 16:00' },
              { Dia: 'Jueves', Horas: '14:00 - 16:00' }
            ]
          }
        ]
      }
    ]
  };
}

function crearMateriaSeleccionada(
  overrides: Partial<MateriaHorario> = {}
): MateriaHorario {
  return {
    codigo: 'INF-101',
    nombre: 'Programación I',
    seleccionada: true,
    idMateria: 1,
    estadoFiltro: 'normal',
    opciones: [{
      idDocente: 1,
      docente: 'Ana Torres',
      paralelo: 1,
      horario: 'Lunes 08:00-10:00',
      obligatorio: false
    }],
    ...overrides
  };
}

function leerPdf(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const lector = new FileReader();

    lector.onload = () => {
      const bytes = new Uint8Array(lector.result as ArrayBuffer);

      resolve(new TextDecoder('latin1').decode(bytes));
    };
    lector.onerror = () => reject(lector.error);
    lector.readAsArrayBuffer(blob);
  });
}

function configurarDescarga() {
  const blobs: Blob[] = [];
  const crearUrl = vi.fn((archivo: Blob | MediaSource) => {
    if (archivo instanceof Blob) {
      blobs.push(archivo);
    }

    return 'blob:horario';
  });
  const revocarUrl = vi.fn((_url: string) => undefined);

  class URLConBlob extends URL {
    static override createObjectURL = crearUrl;
    static override revokeObjectURL = revocarUrl;
  }

  vi.stubGlobal('URL', URLConBlob);

  let nombreArchivo = '';
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
    function (this: HTMLAnchorElement) {
      nombreArchivo = this.download;
    }
  );

  return {
    blobs,
    crearUrl,
    revocarUrl,
    obtenerNombreArchivo: () => nombreArchivo
  };
}

describe('HorariosComponent', () => {
  let component: HorariosComponent;
  let fixture: ComponentFixture<HorariosComponent>;
  let http: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [HorariosComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    TestBed.inject(LanguageService).setLanguage('es');
    fixture = TestBed.createComponent(HorariosComponent);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    TestBed.inject(LanguageService).setLanguage('es');
  });

  function llenarFormulario(
    overrides: {
      sigla?: string;
      nombre?: string;
      paralelo?: number;
      docente?: string;
    } = {}
  ): void {
    component.formulario.sigla = overrides.sigla ?? 'INF-101';
    component.formulario.nombre = overrides.nombre ?? 'Programación I';
    component.formulario.paralelo = overrides.paralelo ?? 1;
    component.formulario.docente = overrides.docente ?? 'Ana Torres';
    component.formulario.bloques = [
      { dia: 1, horaInicio: '08:00', horaFin: '10:00' }
    ];
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('starts with an empty panel and no pending subjects', () => {
    expect(component.materias.length).toBe(0);
    expect(component.materiasCrudas.length).toBe(0);
    expect(component.materiasSeleccionadas.length).toBe(0);
    expect(component.hayHorarios).toBe(false);
    expect(component.totalHorarios).toBe(0);
  });

  it('does not request the backend on startup', () => {
    http.expectNone(request => request.url.includes(URL_OBTENER_DATOS));
  });

  it('displays the semester subjects title in Spanish', () => {
    const compiled = fixture.nativeElement as HTMLElement;

    expect(compiled.textContent).toContain(
      HORARIOS_MESSAGES.SEMESTER_SUBJECTS
    );
  });

  /* =========================
     FORMULARIO
     ========================= */

  it('opens the add modal with an empty form', () => {
    component.abrirModalAgregar();

    expect(component.modalAgregarAbierto).toBe(true);
    expect(component.formulario.sigla).toBe('');
    expect(component.formulario.bloques.length).toBe(1);
  });

  it('validates the form before adding a subject', () => {
    expect(component.formularioValido).toBe(false);

    llenarFormulario();
    expect(component.formularioValido).toBe(true);

    component.formulario.bloques[0].horaFin = '07:00';
    expect(component.formularioValido).toBe(false);
  });

  it('adds a subject to the raw list and clears the form', () => {
    llenarFormulario();
    component.agregarMateria();

    expect(component.materiasCrudas).toEqual([
      {
        siglaMateria: 'INF-101',
        paralelo: 1,
        nombreMateria: 'Programación I',
        horarios: [
          { docenteNombre: 'Ana Torres', dia: 1, horas: '08:00 - 10:00' }
        ]
      }
    ]);

    expect(component.formulario.sigla).toBe('');
    expect(component.formulario.bloques.length).toBe(1);
  });

  it('blocks a duplicated subject with a controlled error', () => {
    llenarFormulario();
    component.agregarMateria();

    llenarFormulario();
    component.agregarMateria();

    expect(component.materiasCrudas.length).toBe(1);
    expect(component.errorFormulario).toBe(
      HORARIOS_MESSAGES.DUPLICATE_SUBJECT
    );

    component.formulario.paralelo = 2;
    component.agregarMateria();

    expect(component.materiasCrudas.length).toBe(2);
    expect(component.errorFormulario).toBe('');
  });

  it('reuses a pending subject into the form', () => {
    component.materiasCrudas.push(crearCruda());

    component.reutilizarMateria(0);

    expect(component.formulario.sigla).toBe('INF-101');
    expect(component.formulario.nombre).toBe('Programación I');
    expect(component.formulario.docente).toBe('Ana Torres');
    expect(component.formulario.paralelo).toBe(1);
    expect(component.formulario.bloques.length).toBe(1);
  });

  it('ignores an incomplete subject', () => {
    component.formulario.sigla = 'INF-101';
    component.agregarMateria();

    expect(component.materiasCrudas.length).toBe(0);
  });

  it('adds and removes schedule blocks', () => {
    component.agregarBloque();
    expect(component.formulario.bloques.length).toBe(2);

    component.quitarBloque(0);
    expect(component.formulario.bloques.length).toBe(1);

    component.quitarBloque(0);
    expect(component.formulario.bloques.length).toBe(1);
  });

  it('removes a pending subject by index', () => {
    component.materiasCrudas.push(crearCruda(), crearCruda({
      siglaMateria: 'INF-202',
      nombreMateria: 'Estructuras de Datos'
    }));

    component.quitarMateriaCruda(0);

    expect(component.materiasCrudas.length).toBe(1);
    expect(component.materiasCrudas[0].siglaMateria).toBe('INF-202');
  });

  it('renders the pending subjects with their teacher and schedule', () => {
    component.materiasCrudas.push(crearCruda());

    const boton = fixture.nativeElement.querySelector(
      '.header-actions .btn-agregar'
    ) as HTMLButtonElement;
    boton.click();
    fixture.detectChanges();

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(component.modalAgregarAbierto).toBe(true);
    expect(texto).toContain('Programación I');
    expect(texto).toContain('Ana Torres');
    expect(texto).toContain('Lunes 08:00-10:00');
  });

  /* =========================
     ENVÍO AL BACKEND
     ========================= */

  it('sends the raw subjects in the format expected by obtenerDatos', () => {
    component.materiasCrudas.push(
      crearCruda(),
      crearCruda({ paralelo: 2, horarios: [
        { docenteNombre: 'Pedro Salas', dia: 2, horas: '14:00 - 16:00' }
      ] }),
      crearCruda({
        siglaMateria: 'INF-202',
        nombreMateria: 'Estructuras de Datos',
        horarios: [
          { docenteNombre: 'Luis Vega', dia: 2, horas: '09:30 - 10:45' }
        ]
      })
    );

    component.enviarMaterias();
    fixture.detectChanges();

    const peticion = expectObtenerDatos(http);
    const cuerpo = peticion.request.body as HorarioMateriaRequest[];

    expect(peticion.request.method).toBe('POST');
    expect(cuerpo).toEqual(component.materiasCrudas);

    // El backend solo reconoce camelCase: PascalCase o sufijo "1" responde 500.
    expect(Object.keys(cuerpo[0]).sort()).toEqual([
      'horarios',
      'nombreMateria',
      'paralelo',
      'siglaMateria'
    ]);
    expect(Object.keys(cuerpo[0].horarios[0]).sort()).toEqual([
      'dia',
      'docenteNombre',
      'horas'
    ]);

    expect(cuerpo[0].siglaMateria).toBe('INF-101');
    expect(cuerpo[0].horarios[0]).toEqual({
      docenteNombre: 'Ana Torres',
      dia: 1,
      horas: '08:00 - 10:00'
    });

    peticion.flush({ sessionId: 'sesion-1', materias: [] });
  });

  it('sends the sessionId when reloading subjects', () => {
    component.materiasCrudas.push(crearCruda());
    component.sessionId = 'sesion-1';

    component.enviarMaterias();

    const peticion = expectObtenerDatos(http);
    expect(peticion.request.params.get('sessionId')).toBe('sesion-1');
    peticion.flush({ sessionId: 'sesion-1', materias: [] });
  });

  it('builds the left panel from the obtenerDatos response', () => {
    component.materiasCrudas.push(
      crearCruda(),
      crearCruda({ paralelo: 2, horarios: [
        { docenteNombre: 'Pedro Salas', dia: 2, horas: '14:00 - 16:00' }
      ] }),
      crearCruda({
        siglaMateria: 'INF-202',
        nombreMateria: 'Estructuras de Datos',
        horarios: [
          { docenteNombre: 'Luis Vega', dia: 2, horas: '09:30 - 10:45' }
        ]
      })
    );

    component.enviarMaterias();
    fixture.detectChanges();

    expectObtenerDatos(http).flush(respuestaEjemplo());
    fixture.detectChanges();

    expect(component.materias.map(materia => materia.codigo)).toEqual([
      'INF-101',
      'INF-202'
    ]);

    const programacion = component.materias[0];
    expect(programacion.nombre).toBe('Programación I');
    expect(programacion.seleccionada).toBe(true);
    expect(programacion.opciones.length).toBe(2);
    expect(programacion.opciones[0]).toEqual({
      idDocente: 1,
      docente: 'Ana Torres',
      paralelo: 1,
      horario: 'Lunes 08:00-10:00 · Miércoles 08:00-10:00',
      obligatorio: false
    });

    expect(component.materiasSeleccionadas.map(materia => materia.codigo))
      .toEqual(['INF-101', 'INF-202']);
    expect(component.totalHorarios).toBe(2);
  });

  it('keeps the panel empty when obtenerDatos fails', () => {
    component.materiasCrudas.push(crearCruda());
    component.enviarMaterias();
    fixture.detectChanges();

    expectObtenerDatos(http).error(new ProgressEvent('error'));
    fixture.detectChanges();

    expect(component.materias.length).toBe(0);
    expect(component.hayHorarios).toBe(false);
  });

  /* =========================
     OFERTAS Y CALENDARIO
     ========================= */

  /* =========================
     CARGA AUTOMÁTICA
     ========================= */

  it('shows the automatic loading button', () => {
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain(HORARIOS_MESSAGES.AUTO_LOAD_SUBJECTS);
  });

  it('loads subjects automatically by career and student and keeps the session', () => {
    vi.spyOn(TestBed.inject(AuthService), 'obtenerUsuario').mockReturnValue(
      { id: 7 } as ReturnType<AuthService['obtenerUsuario']>
    );

    component.abrirModalAutomatico();

    const carreras = http.expectOne(
      request => request.url.includes('/materias/carreras-totales')
    );
    carreras.flush(['Ingeniería de Sistemas']);

    expect(component.carreraTotalSeleccionada).toBe('Ingeniería de Sistemas');

    component.sessionId = 'sesion-previa';
    component.cargarMateriasAutomaticas();

    const automaticas = http.expectOne(
      request => request.url.includes('/horarios/materias-automaticas')
    );
    expect(automaticas.request.method).toBe('GET');
    expect(automaticas.request.params.get('carreraTotal'))
      .toBe('Ingeniería de Sistemas');
    expect(automaticas.request.params.get('idEstudiante')).toBe('7');
    automaticas.flush([crearCruda({
      siglaMateria: 'INF-305',
      nombreMateria: 'Bases de Datos'
    })]);

    const datos = expectObtenerDatos(http);
    expect(datos.request.params.get('sessionId')).toBe('sesion-previa');
    datos.flush({
      sessionId: 'sesion-previa',
      materias: [{
        idMateria: 1,
        NombreMateria: 'Bases de Datos',
        Ofertas: []
      }]
    });

    expect(component.sessionId).toBe('sesion-previa');
    expect(component.materiasCrudas.length).toBe(1);
    expect(component.materias.map(materia => materia.codigo)).toEqual(['INF-305']);
    expect(component.modalAutomaticoAbierto).toBe(false);
  });

  it('does not add duplicated subjects on repeated automatic loads', () => {
    vi.spyOn(TestBed.inject(AuthService), 'obtenerUsuario').mockReturnValue(
      { id: 7 } as ReturnType<AuthService['obtenerUsuario']>
    );

    component.materiasCrudas.push(crearCruda());

    component.abrirModalAutomatico();
    http.expectOne(
      request => request.url.includes('/materias/carreras-totales')
    ).flush(['Sistemas']);

    component.cargarMateriasAutomaticas();
    http.expectOne(
      request => request.url.includes('/horarios/materias-automaticas')
    ).flush([crearCruda()]);
    expectObtenerDatos(http).flush({ sessionId: 'sesion-1', materias: [] });

    expect(component.materiasCrudas.length).toBe(1);
  });

  it('recovers the real sigla from the PascalCase automatic response', async () => {
    vi.spyOn(TestBed.inject(AuthService), 'obtenerUsuario').mockReturnValue(
      { id: 2 } as ReturnType<AuthService['obtenerUsuario']>
    );

    component.abrirModalAutomatico();
    http.expectOne(
      request => request.url.includes('/materias/carreras-totales')
    ).flush(['Ingeniería en Sistemas']);

    component.cargarMateriasAutomaticas();

    const automaticas = http.expectOne(
      request => request.url.includes('/horarios/materias-automaticas')
    );
    automaticas.flush([{
      SiglaMateria1: 'FHC-140',
      Paralelo1: 2,
      NombreMateria1: 'Formación Humanística',
      Horarios: [{
        DocenteNombre1: 'Juan Pérez',
        Dia: 1,
        horas: '08:00 - 09:30'
      }]
    }]);

    expectObtenerDatos(http).flush({
      sessionId: 'sesion-1',
      materias: [{
        idMateria: 1,
        NombreMateria: 'Formación Humanística',
        Ofertas: [{
          idDocente: 1,
          Docente: 'Juan Pérez',
          Paralelo: 2,
          Horarios: [{ Dia: 'Lunes', Horas: '08:00 - 09:30' }]
        }]
      }]
    });

    expect(component.materiasCrudas).toEqual([{
      siglaMateria: 'FHC-140',
      paralelo: 2,
      nombreMateria: 'Formación Humanística',
      horarios: [{
        docenteNombre: 'Juan Pérez',
        dia: 1,
        horas: '08:00 - 09:30'
      }]
    }]);
    expect(component.materias[0].codigo).toBe('FHC-140');
    expect(component.codigoMateriaVisible(component.materias[0])).toBe('FHC-140');

    component.soluciones = [{
      cantidadMaterias: 1,
      puntuacion: 1,
      horarios: [{
        materia: 'Formación Humanística',
        docente: 'Juan Pérez',
        horarios: [{ dia: 'Lunes', horaInicio: '08:00', horaFin: '09:30' }]
      }]
    }];
    component.seleccionarSolucion(0);

    const control = configurarDescarga();
    await component.descargarHorario();

    const pdf = await leerPdf(control.blobs[0]);
    expect(pdf).toContain('FHC-140');
    expect(pdf).not.toContain('MAT-1');
  });

  function cargarPanel(): void {
    component.materiasCrudas.push(
      crearCruda(),
      crearCruda({ paralelo: 2, horarios: [
        { docenteNombre: 'Pedro Salas', dia: 2, horas: '14:00 - 16:00' }
      ] }),
      crearCruda({
        siglaMateria: 'INF-202',
        nombreMateria: 'Estructuras de Datos',
        horarios: [
          { docenteNombre: 'Luis Vega', dia: 2, horas: '09:30 - 10:45' }
        ]
      })
    );

    component.enviarMaterias();
    fixture.detectChanges();
    expectObtenerDatos(http).flush(respuestaEjemplo());
    fixture.detectChanges();
  }

  function agregarMateriasSeleccionadas(cantidad: number): void {
    let indice = 1;

    while (component.cantidadMateriasSeleccionadas < cantidad) {
      const materia = {
        ...component.materias[0],
        codigo: `TEST-${indice}`,
        nombre: `Materia de prueba ${indice}`,
        idMateria: 100 + indice,
        seleccionada: true,
        estadoFiltro: 'normal' as const,
        opciones: []
      };

      component.materias.push(materia);
      component.materiasSeleccionadas.push(materia);
      indice++;
    }
  }

  it('shows the schedule option that matches the current page', () => {
    cargarPanel();

    const programacion = component.materias[0];
    expect(component.obtenerBloquesMateria(programacion, 'Lunes')).toEqual([
      { inicio: '08:00', fin: '10:00' }
    ]);

    component.siguiente();
    fixture.detectChanges();

    expect(component.paginaActual).toBe(2);
    expect(component.obtenerBloquesMateria(programacion, 'Lunes')).toEqual([]);
    expect(component.obtenerBloquesMateria(programacion, 'Martes')).toEqual([
      { inicio: '14:00', fin: '16:00' }
    ]);
  });

  it('expands a subject to list its offers with teacher and schedule', () => {
    cargarPanel();

    const tarjeta = fixture.nativeElement.querySelector(
      '.materia-horario'
    ) as HTMLElement;
    const toggle = tarjeta.querySelector(
      '.materia-horario__toggle'
    ) as HTMLButtonElement;
    const lista = fixture.nativeElement.querySelector(
      '.panel-list'
    ) as HTMLElement;

    expect(tarjeta.querySelectorAll('.oferta').length).toBe(0);
    expect(lista.classList.contains('con-expandida')).toBe(false);

    toggle.click();
    fixture.detectChanges();

    const ofertas = tarjeta.querySelectorAll('.oferta');
    expect(ofertas.length).toBe(2);
    expect(component.estaExpandida(component.materias[0])).toBe(true);
    expect(lista.classList.contains('con-expandida')).toBe(true);

    const texto = tarjeta.textContent ?? '';
    expect(texto).toContain('Ana Torres');
    expect(texto).toContain('Pedro Salas');

    toggle.click();
    fixture.detectChanges();

    expect(tarjeta.querySelectorAll('.oferta').length).toBe(0);
    expect(component.estaExpandida(component.materias[0])).toBe(false);
    expect(lista.classList.contains('con-expandida')).toBe(false);

    const segundaTarjeta = fixture.nativeElement.querySelectorAll(
      '.materia-horario'
    )[1] as HTMLElement;
    const segundoToggle = segundaTarjeta.querySelector(
      '.materia-horario__toggle'
    ) as HTMLButtonElement;

    segundoToggle.click();
    fixture.detectChanges();

    expect(component.estaExpandida(component.materias[0])).toBe(false);
    expect(component.estaExpandida(component.materias[1])).toBe(true);
  });

  it('detects a subject inside and outside its schedule', () => {
    cargarPanel();

    const estructuras = component.materias.find(
      materia => materia.codigo === 'INF-202'
    );

    expect(estructuras).toBeTruthy();
    expect(component.estaMateriaEnHorario(estructuras!, 'Martes', '09:30'))
      .toBe(true);
    expect(component.estaMateriaEnHorario(estructuras!, 'Lunes', '09:30'))
      .toBe(false);
  });

  it('blocks deselection below four selected subjects', () => {
    cargarPanel();

    const programacion = component.materias[0];
    component.seleccionarMateria(programacion);

    expect(programacion.seleccionada).toBe(true);
    expect(component.modalMinimoMateriasAbierto).toBe(true);

    agregarMateriasSeleccionadas(5);
    component.cerrarModalMinimoMaterias();
    component.seleccionarMateria(programacion);

    expect(programacion.seleccionada).toBe(false);
    expect(component.cantidadMateriasSeleccionadas).toBe(4);
    expect(
      component.materiasSeleccionadas.some(
        materia => materia.codigo === 'INF-101'
      )
    ).toBe(false);
  });

  /* =========================
     PAGINACIÓN
     ========================= */

  it('initializes pagination from the selected subjects', () => {
    cargarPanel();

    expect(component.totalHorarios).toBe(2);
    expect(component.paginaActual).toBe(1);
  });

  it('moves between schedule pages', () => {
    cargarPanel();

    component.siguiente();
    expect(component.paginaActual).toBe(2);

    component.siguiente();
    expect(component.paginaActual).toBe(2);

    component.anterior();
    expect(component.paginaActual).toBe(1);

    component.anterior();
    expect(component.paginaActual).toBe(1);
  });

  /* =========================
     FILTROS DE GENERACIÓN
     ========================= */

  it('builds the default filters payload', () => {
    cargarPanel();

    expect(component.construirFiltros()).toEqual({
      cantidadMaterias: { min: 4, max: 6 },
      materiasObligatorias: [],
      materiasExcluidas: [],
      docentes: {},
      evitarHuecos: false
    });
  });

  it('marks a subject as required or excluded keeping them exclusive', () => {
    cargarPanel();
    agregarMateriasSeleccionadas(5);

    const programacion = component.materias[0];

    component.alternarObligatoria(programacion);

    expect(programacion.estadoFiltro).toBe('obligatoria');
    expect(component.construirFiltros().materiasObligatorias).toEqual([1]);

    component.alternarExcluida(programacion);

    expect(programacion.estadoFiltro).toBe('excluida');
    expect(component.construirFiltros().materiasObligatorias).toEqual([]);
    expect(component.construirFiltros().materiasExcluidas).toEqual([1]);

    component.alternarExcluida(programacion);

    expect(programacion.estadoFiltro).toBe('normal');
    expect(component.cantidadMateriasSeleccionadas).toBe(5);
  });

  it('requires a subject and its teacher in the filters payload', () => {
    cargarPanel();

    const programacion = component.materias[0];
    component.alternarObligatoria(programacion);
    component.alternarDocenteObligatorio(programacion.opciones[0]);

    const filtros = component.construirFiltros();

    expect(filtros.materiasObligatorias).toEqual([1]);
    expect(filtros.docentes).toEqual({ 1: [1] });

    component.alternarDocenteObligatorio(programacion.opciones[0]);

    expect(component.construirFiltros().docentes).toEqual({});
  });

  it('ignores the teachers of an excluded subject', () => {
    cargarPanel();
    agregarMateriasSeleccionadas(5);

    const estructuras = component.materias.find(
      materia => materia.codigo === 'INF-202'
    );

    expect(estructuras).toBeTruthy();

    component.alternarExcluida(estructuras!);
    component.alternarDocenteObligatorio(estructuras!.opciones[0]);

    const filtros = component.construirFiltros();

    expect(filtros.materiasExcluidas).toEqual([2]);
    expect(filtros.docentes).toEqual({});
  });

  it('normalizes the subject count range', () => {
    component.cantidadMin = 2;
    component.cantidadMax = 1;

    expect(component.construirFiltros().cantidadMaterias).toEqual({
      min: 4,
      max: 4
    });

    component.cantidadMin = 0;
    component.cantidadMax = Number('');

    expect(component.construirFiltros().cantidadMaterias).toEqual({
      min: 4,
      max: 4
    });

    component.cantidadMin = 3;
    component.cantidadMax = 5;

    expect(component.construirFiltros().cantidadMaterias).toEqual({
      min: 4,
      max: 5
    });
  });

  it('clamps quantity inputs and corrects an inverted range on blur', () => {
    const inputs = fixture.nativeElement.querySelectorAll(
      '.panel-filtros__cantidad input'
    ) as NodeListOf<HTMLInputElement>;
    const [minimo, maximo] = Array.from(inputs);

    expect(minimo.getAttribute('min')).toBe('4');
    expect(minimo.getAttribute('max')).toBe('8');
    expect(maximo.getAttribute('min')).toBe('4');
    expect(maximo.getAttribute('max')).toBe('8');

    component.cantidadMin = 9;
    minimo.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(component.cantidadMin).toBe(8);
    expect(component.cantidadMax).toBe(8);

    component.cantidadMin = 2;
    component.cantidadMax = 6;
    minimo.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(component.cantidadMin).toBe(4);
    expect(component.cantidadMax).toBe(6);

    component.cantidadMin = 6;
    component.cantidadMax = 3;
    maximo.dispatchEvent(new Event('blur'));
    fixture.detectChanges();

    expect(component.cantidadMin).toBe(4);
    expect(component.cantidadMax).toBe(4);
  });

  it('requires four selected subjects before generating schedules', () => {
    cargarPanel();

    component.generarHorarios();
    fixture.detectChanges();

    expect(component.modalMinimoMateriasAbierto).toBe(true);
    expect(
      fixture.nativeElement.querySelectorAll('.modal--validacion button').length
    ).toBe(1);
    expect(
      fixture.nativeElement.querySelector('.modal--validacion').textContent
    ).toContain(
      'Debes tener mínimo 4 materias seleccionadas para crear tu horario.'
    );
    expect(component.generandoHorarios).toBe(false);
  });

  it('blocks excluding a selected subject if fewer than four would remain', () => {
    cargarPanel();
    agregarMateriasSeleccionadas(4);

    const materia = component.materias[0];
    component.alternarExcluida(materia);

    expect(materia.estadoFiltro).toBe('normal');
    expect(component.cantidadMateriasSeleccionadas).toBe(4);
    expect(component.modalMinimoMateriasAbierto).toBe(true);
  });

  it('omits the no-gaps control while keeping its request value false', () => {
    expect(
      fixture.nativeElement.querySelector('.panel-filtros__huecos')
    ).toBeNull();
    expect(component.construirFiltros().evitarHuecos).toBe(false);
  });

  it('toggles the required and excluded chips of a subject', () => {
    cargarPanel();
    agregarMateriasSeleccionadas(5);
    fixture.detectChanges();

    const tarjeta = fixture.nativeElement.querySelector(
      '.materia-horario'
    ) as HTMLElement;
    const [obligatoria, excluida] = Array.from(
      tarjeta.querySelectorAll('.materia-horario__filtros .chip')
    ) as HTMLButtonElement[];

    expect(obligatoria.getAttribute('aria-pressed')).toBe('false');

    obligatoria.click();
    fixture.detectChanges();

    expect(component.materias[0].estadoFiltro).toBe('obligatoria');
    expect(obligatoria.getAttribute('aria-pressed')).toBe('true');

    excluida.click();
    fixture.detectChanges();

    expect(component.materias[0].estadoFiltro).toBe('excluida');
    expect(obligatoria.getAttribute('aria-pressed')).toBe('false');
    expect(excluida.getAttribute('aria-pressed')).toBe('true');
  });

  it('marks a teacher as required from the expanded offers', () => {
    cargarPanel();

    const tarjeta = fixture.nativeElement.querySelector(
      '.materia-horario'
    ) as HTMLElement;
    const toggle = tarjeta.querySelector(
      '.materia-horario__toggle'
    ) as HTMLButtonElement;

    toggle.click();
    fixture.detectChanges();

    const chip = tarjeta.querySelector(
      '.oferta .chip--docente'
    ) as HTMLButtonElement;

    expect(chip.textContent).toContain(HORARIOS_MESSAGES.TEACHER_FREE);

    chip.click();
    fixture.detectChanges();

    expect(component.materias[0].opciones[0].obligatorio).toBe(true);
    expect(chip.getAttribute('aria-pressed')).toBe('true');
    expect(chip.textContent).toContain(HORARIOS_MESSAGES.TEACHER_REQUIRED);
  });

  it('keeps the subject filters when the panel is rebuilt', () => {
    cargarPanel();

    component.alternarObligatoria(component.materias[0]);

    component.materiasCrudas.push(crearCruda({
      siglaMateria: 'INF-305',
      nombreMateria: 'Bases de Datos'
    }));
    component.enviarMaterias();
    fixture.detectChanges();

    expectObtenerDatos(http).flush(respuestaEjemplo());
    fixture.detectChanges();

    const programacion = component.materias.find(
      materia => materia.codigo === 'INF-101'
    );

    expect(programacion?.estadoFiltro).toBe('obligatoria');
    expect(component.construirFiltros().materiasObligatorias).toEqual([1]);
  });

  /* =========================
     MISCELÁNEO
     ========================= */

  it('returns a deterministic color for a subject', () => {
    expect(component.obtenerColorMateria('INF-101')).toBe(
      component.obtenerColorMateria('inf-101')
    );
    expect(component.obtenerColorMateria('INF-101')).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('keeps a maximum of 4 subjects per page', () => {
    expect(component.materiasPorPagina).toBe(4);
  });

  it('localizes the add modal in both languages', () => {
    const languageService = TestBed.inject(LanguageService);

    component.abrirModalAgregar();
    languageService.setLanguage('en');
    fixture.detectChanges();

    let texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(texto).toContain(HORARIOS_MESSAGES_EN.SIGLA);
    expect(texto).toContain(HORARIOS_MESSAGES_EN.TEACHER);
    expect(texto).toContain(HORARIOS_MESSAGES_EN.SEND_SUBJECTS);
    expect(texto).toContain(HORARIOS_MESSAGES_EN.SUBJECTS_TO_SEND_EMPTY);

    languageService.setLanguage('es');
    fixture.detectChanges();

    texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(texto).toContain(HORARIOS_MESSAGES.SIGLA);
    expect(texto).toContain(HORARIOS_MESSAGES.TEACHER);
    expect(texto).toContain(HORARIOS_MESSAGES.SEND_SUBJECTS);
  });

  it('muestra la etiqueta singular y plural en ambos idiomas', () => {
    const languageService = TestBed.inject(LanguageService);

    component.materiasSeleccionadas = [crearMateriaSeleccionada()];
    languageService.setLanguage('es');

    expect(component.etiquetaMateriasSeleccionadas)
      .toBe(HORARIOS_MESSAGES.SELECTED_SUBJECT);

    component.materiasSeleccionadas = [
      crearMateriaSeleccionada(),
      crearMateriaSeleccionada()
    ];

    expect(component.etiquetaMateriasSeleccionadas)
      .toBe(HORARIOS_MESSAGES.SELECTED_SUBJECTS);

    languageService.setLanguage('en');

    expect(component.etiquetaMateriasSeleccionadas)
      .toBe(HORARIOS_MESSAGES_EN.SELECTED_SUBJECTS);

    component.materiasSeleccionadas = [crearMateriaSeleccionada()];

    expect(component.etiquetaMateriasSeleccionadas)
      .toBe(HORARIOS_MESSAGES_EN.SELECTED_SUBJECT);
  });
  it('muestra el botón de descarga, un estado vacío correcto y el botón deshabilitado sin datos', () => {
    component.mensajeDescarga = 'anterior';
    component.errorDescarga = 'anterior';

    const boton = fixture.nativeElement.querySelector(
      '.header-actions .btn-descargar'
    ) as HTMLButtonElement;

    expect(boton).toBeTruthy();

    boton.click();
    fixture.detectChanges();

    expect(component.modalDescargarAbierto).toBe(true);
    expect(component.mensajeDescarga).toBe('');
    expect(component.errorDescarga).toBe('');
    expect(component.mostrarResumenOpcion).toBe(false);
    expect(component.puedeDescargarHorario).toBe(false);

    const modal = fixture.nativeElement.querySelector('.modal-descarga') as HTMLElement;
    expect(modal).toBeTruthy();
    expect(modal.textContent).toContain(HORARIOS_MESSAGES.DOWNLOAD_NO_OPTION);
    expect(modal.textContent).not.toContain('Opción 1 de 0');

    const botonDescarga = modal.querySelector(
      '.modal-footer .btn-agregar'
    ) as HTMLButtonElement;
    expect(botonDescarga.disabled).toBe(true);
  });

  it('descarga un PDF válido con el contenido completo y limpia la URL', async () => {
    const control = configurarDescarga();
    const programarLimpieza = vi.spyOn(globalThis, 'setTimeout');
    component.materiasSeleccionadas = [crearMateriaSeleccionada()];
    component.abrirModalDescargar();
    fixture.detectChanges();

    const botonDescarga = fixture.nativeElement.querySelector(
      '.modal-footer .btn-agregar'
    ) as HTMLButtonElement;
    expect(botonDescarga.disabled).toBe(false);

    await component.descargarHorario();
    await new Promise<void>(resolve => setTimeout(resolve, 0));
    fixture.detectChanges();

    expect(control.crearUrl).toHaveBeenCalledTimes(1);
    expect(control.obtenerNombreArchivo())
      .toMatch(/^horario-unihub-\d{4}-\d{2}-\d{2}\.pdf$/);
    expect(control.blobs).toHaveLength(1);
    expect(control.blobs[0].type).toBe('application/pdf');

    const pdf = await leerPdf(control.blobs[0]);
    expect(pdf.startsWith('%PDF-')).toBe(true);
    expect(pdf).toContain('INF-101');
    expect(pdf).toContain('Programaci');
    expect(pdf).toContain('Ana Torres');
    expect(pdf).toContain('Lunes');
    expect(pdf).toContain('08:00');

    expect(control.revocarUrl).not.toHaveBeenCalled();

    const indiceLimpieza = programarLimpieza.mock.calls.findIndex(
      llamada => llamada[1] === 60_000
    );

    expect(indiceLimpieza).toBeGreaterThanOrEqual(0);

    const temporizador = programarLimpieza.mock.results[indiceLimpieza].value;
    clearTimeout(temporizador as ReturnType<typeof setTimeout>);

    const limpiarUrl = programarLimpieza.mock.calls[indiceLimpieza][0];

    if (typeof limpiarUrl !== 'function') {
      throw new Error('No se programó la limpieza de la URL');
    }

    limpiarUrl();

    expect(control.revocarUrl).toHaveBeenCalledExactlyOnceWith('blob:horario');
    expect(component.mensajeDescarga).toBe(HORARIOS_MESSAGES.DOWNLOAD_SUCCESS);
    expect(component.errorDescarga).toBe('');
    expect(component.descargandoHorario).toBe(false);
    expect(fixture.nativeElement.querySelector(
      '.horarios-descarga-status[role="status"]'
    )?.textContent).toContain(HORARIOS_MESSAGES.DOWNLOAD_SUCCESS);
  });

  it('exporta la solución generada seleccionada y no otra', async () => {
    const control = configurarDescarga();

    component.soluciones = [
      {
        cantidadMaterias: 1,
        puntuacion: 10,
        horarios: [{
          materia: 'INF-101 Programación I',
          docente: 'Ana Torres',
          horarios: [{ dia: 'Lunes', horaInicio: '08:00', horaFin: '10:00' }]
        }]
      },
      {
        cantidadMaterias: 1,
        puntuacion: 8,
        horarios: [{
          materia: 'INF-202 Estructuras de Datos',
          docente: 'Luis Vega',
          horarios: [{ dia: 'Martes', horaInicio: '14:00', horaFin: '16:00' }]
        }]
      }
    ];

    component.seleccionarSolucion(1);
    await component.descargarHorario();

    const pdf = await leerPdf(control.blobs[0]);

    expect(pdf).toContain('INF-202');
    expect(pdf).toContain('Estructuras de Datos');
    expect(pdf).toContain('Luis Vega');
    expect(pdf).toContain('Martes');
    expect(pdf).toContain('14:00');
    expect(pdf).not.toContain('Ana Torres');
    expect(component.numeroOpcionActual).toBe(2);
    expect(component.totalOpcionesActual).toBe(2);
  });

  it('exporta los códigos MAT auténticos sin tratarlos como placeholders', async () => {
    const control = configurarDescarga();
    const materias = [
      ['mat-143', 'Probabilidad y Estadística II'],
      ['mat-133', 'Cálculo II'],
      ['mat-252', 'Investigación Operativa II y Laboratorio']
    ].map(([codigo, nombre], indice) => crearMateriaSeleccionada({
      codigo,
      nombre,
      idMateria: indice + 1,
      opciones: [{
        idDocente: indice + 1,
        docente: `Docente ${indice + 1}`,
        paralelo: 1,
        horario: 'Lunes 08:00-10:00',
        obligatorio: false
      }]
    }));

    component.materiasSeleccionadas = materias;

    expect(component.codigoMateriaVisible(materias[0])).toBe('mat-143');

    await component.descargarHorario();

    const pdf = await leerPdf(control.blobs[0]);

    expect(pdf).toContain('mat-143');
    expect(pdf).toContain('mat-133');
    expect(pdf).toContain('mat-252');
  });

  it('no exporta identificadores sintéticos MAT generados por el frontend', async () => {
    const control = configurarDescarga();

    component.materiasCrudas = [{
      siglaMateria: 'INF-101',
      paralelo: 1,
      nombreMateria: 'Programación I',
      horarios: []
    }];
    component.enviarMaterias();

    expectObtenerDatos(http).flush({
      sessionId: 'sesion-1',
      materias: [{
        idMateria: 99,
        NombreMateria: 'Materia sin sigla',
        Ofertas: [{
          idDocente: 1,
          Docente: 'Ana Torres',
          Paralelo: 1,
          Horarios: [{ Dia: 'Lunes', Horas: '08:00 - 10:00' }]
        }]
      }]
    });

    const sintetica = component.materias.find(
      materia => materia.idMateria === 99
    );

    expect(sintetica?.codigo).toBe('MAT-99');
    expect(sintetica?.codigoEsPlaceholder).toBe(true);
    expect(component.codigoMateriaVisible(sintetica!)).toBe('—');

    await component.descargarHorario();

    const pdf = await leerPdf(control.blobs[0]);

    expect(pdf).toContain('Materia sin sigla');
    expect(pdf).not.toContain('MAT-99');
  });

  it('usa el código correcto de cada materia en la opción activa', async () => {
    const control = configurarDescarga();

    component.soluciones = [
      {
        cantidadMaterias: 2,
        puntuacion: 2,
        horarios: [
          {
            materia: 'MAT-143 Probabilidad y Estadística II',
            docente: 'Docente Probabilidad',
            horarios: [{ dia: 'Lunes', horaInicio: '08:00', horaFin: '10:00' }]
          },
          {
            materia: 'MAT-133 Cálculo II',
            docente: 'Docente Cálculo',
            horarios: [{ dia: 'Martes', horaInicio: '10:00', horaFin: '12:00' }]
          }
        ]
      },
      {
        cantidadMaterias: 1,
        puntuacion: 1,
        horarios: [{
          materia: 'MAT-252 Investigación Operativa II y Laboratorio',
          docente: 'Docente Investigación',
          horarios: [{ dia: 'Miércoles', horaInicio: '14:00', horaFin: '16:00' }]
        }]
      }
    ];

    component.seleccionarSolucion(0);
    await component.descargarHorario();

    const pdf = await leerPdf(control.blobs[0]);

    expect(pdf).toContain('MAT-143');
    expect(pdf).toContain('MAT-133');
    expect(pdf).not.toContain('MAT-252');
    expect(component.numeroOpcionActual).toBe(1);
    expect(component.totalOpcionesActual).toBe(2);
  });

  it('exporta exactamente los bloques de la opción generada seleccionada aunque se solapen', async () => {
    const control = configurarDescarga();

    component.soluciones = [
      {
        cantidadMaterias: 4,
        puntuacion: 4,
        horarios: [
          {
            materia: 'ZZT-140 FHC1',
            docente: 'Docente FHC',
            horarios: [{ dia: 'Lunes', horaInicio: '08:00', horaFin: '09:30' }]
          },
          {
            materia: 'ZZT-113 Pruebas de Software',
            docente: 'Docente Pruebas',
            horarios: [{ dia: 'Lunes', horaInicio: '08:00', horaFin: '09:30' }]
          },
          {
            materia: 'ZZT-207 Epistemologia',
            docente: 'Docente Epistemologia',
            horarios: [{ dia: 'Lunes', horaInicio: '10:00', horaFin: '11:30' }]
          },
          {
            materia: 'ZZT-143 Probabilidad y Estadistica II',
            docente: 'Docente Probabilidad',
            horarios: [{ dia: 'Lunes', horaInicio: '10:00', horaFin: '11:30' }]
          }
        ]
      },
      {
        cantidadMaterias: 1,
        puntuacion: 1,
        horarios: [{
          materia: 'Otra opcion',
          docente: 'Otro docente',
          horarios: [{ dia: 'Martes', horaInicio: '12:00', horaFin: '13:00' }]
        }]
      }
    ];

    component.seleccionarSolucion(0);
    fixture.detectChanges();

    const bloquesCalendario = fixture.nativeElement.querySelectorAll(
      '.materia-calendario'
    );
    expect(bloquesCalendario.length).toBe(4);

    await component.descargarHorario();

    const pdf = await leerPdf(control.blobs[0]);

    for (const codigo of ['ZZT-140', 'ZZT-113', 'ZZT-207', 'ZZT-143']) {
      // Una aparición en el calendario y otra en el anexo detallado.
      expect(pdf.split(codigo).length - 1).toBe(2);
    }

    expect(pdf).toContain('Fhc1');
    expect(pdf).toContain('Pruebas de Software');
    expect(pdf).toContain('Epistemologia');
    expect(pdf).toContain('Probabilidad y Estadistica II');

    expect(pdf).not.toContain('Otra opcion');
    expect(pdf).not.toContain('12:00');
    expect(component.numeroOpcionActual).toBe(1);
    expect(component.totalOpcionesActual).toBe(2);
  });

  it('invalida las soluciones generadas cuando las materias se vuelven a normalizar', () => {
    component.soluciones = [
      {
        cantidadMaterias: 1,
        puntuacion: 10,
        horarios: [{
          materia: 'INF-101 Programacion I',
          docente: 'Ana Torres',
          horarios: [{ dia: 'Lunes', horaInicio: '08:00', horaFin: '10:00' }]
        }]
      },
      {
        cantidadMaterias: 1,
        puntuacion: 8,
        horarios: [{
          materia: 'INF-202 Estructuras de Datos',
          docente: 'Luis Vega',
          horarios: [{ dia: 'Martes', horaInicio: '14:00', horaFin: '16:00' }]
        }]
      }
    ];
    component.seleccionarSolucion(0);

    expect(component.numeroOpcionActual).toBe(1);
    expect(component.totalOpcionesActual).toBe(2);

    component.materiasCrudas.push(crearCruda());
    component.enviarMaterias();

    expectObtenerDatos(http).flush({
      sessionId: 'sesion-1',
      materias: [{
        idMateria: 1,
        NombreMateria: 'Programación I',
        Ofertas: []
      }]
    });

    expect(component.soluciones).toEqual([]);
    expect(component.solucionSeleccionadaIndex).toBe(0);
    expect(component.numeroOpcionActual).toBe(component.paginaActual);
    expect(component.totalOpcionesActual).toBe(component.totalHorarios);
    expect(component.materiasSeleccionadas.map(materia => materia.codigo))
      .toEqual(['INF-101']);
  });

  it('invalida las soluciones generadas al cambiar la selección de materias', () => {
    const materia = crearMateriaSeleccionada();
    component.materias.push(materia);
    component.soluciones = [
      {
        cantidadMaterias: 1,
        puntuacion: 10,
        horarios: [{
          materia: 'INF-101 Programacion I',
          docente: 'Ana Torres',
          horarios: [{ dia: 'Lunes', horaInicio: '08:00', horaFin: '10:00' }]
        }]
      },
      {
        cantidadMaterias: 1,
        puntuacion: 8,
        horarios: [{
          materia: 'INF-202 Estructuras de Datos',
          docente: 'Luis Vega',
          horarios: [{ dia: 'Martes', horaInicio: '14:00', horaFin: '16:00' }]
        }]
      }
    ];
    component.seleccionarSolucion(0);

    expect(component.totalOpcionesActual).toBe(2);

    component.seleccionarMateria(materia);

    expect(component.soluciones).toEqual([]);
    expect(component.solucionSeleccionadaIndex).toBe(0);
    expect(component.materiasSeleccionadas).toEqual([]);
    expect(component.totalOpcionesActual).toBe(component.totalHorarios);
    expect(materia.seleccionada).toBe(false);
  });

  it('exporta la opción activa de un horario no generado y avisa materias sin bloque', async () => {
    const control = configurarDescarga();
    cargarPanel();

    component.siguiente();
    await component.descargarHorario();

    const pdf = await leerPdf(control.blobs[0]);

    expect(pdf).toContain('Pedro Salas');
    expect(pdf).toContain('Martes');
    expect(pdf).toContain('14:00');
    expect(pdf).not.toContain('Ana Torres');
    expect(pdf).toContain('Materias sin bloque');
    expect(component.mensajeDescarga).toBe(HORARIOS_MESSAGES.DOWNLOAD_PARTIAL);
  });

  it('no descarga si no hay materias seleccionadas', async () => {
    const control = configurarDescarga();
    component.materiasSeleccionadas = [];

    await component.descargarHorario();

    expect(control.crearUrl).not.toHaveBeenCalled();
    expect(component.errorDescarga).toBe(HORARIOS_MESSAGES.DOWNLOAD_EMPTY);
    expect(component.mensajeDescarga).toBe('');
    expect(component.puedeDescargarHorario).toBe(false);
  });

  it('no descarga si la materia activa no tiene bloques válidos', async () => {
    const control = configurarDescarga();
    component.materiasSeleccionadas = [
      crearMateriaSeleccionada({
        opciones: [{
          idDocente: 1,
          docente: 'Ana Torres',
          paralelo: 1,
          horario: '',
          obligatorio: false
        }]
      })
    ];

    await component.descargarHorario();

    expect(control.crearUrl).not.toHaveBeenCalled();
    expect(component.errorDescarga).toBe(HORARIOS_MESSAGES.DOWNLOAD_EMPTY);
    expect(component.puedeDescargarHorario).toBe(false);
  });

  it('recupera la sigla y el paralelo reales desde las materias crudas', async () => {
    const control = configurarDescarga();
    const materia = crearMateriaSeleccionada({
      codigo: 'Programación I',
      nombre: 'Programación I',
      idMateria: 0,
      opciones: [{
        idDocente: 1,
        docente: 'Ana Torres',
        paralelo: 0,
        horario: 'Lunes 08:00-10:00',
        obligatorio: false
      }]
    });

    component.materiasCrudas = [{
      siglaMateria: 'INF-101',
      paralelo: 1,
      nombreMateria: 'Programación I',
      horarios: [{
        docenteNombre: 'Ana Torres',
        dia: 1,
        horas: '08:00 - 10:00'
      }]
    }];
    component.materiasSeleccionadas = [materia];

    expect(component.codigoMateriaVisible(materia)).toBe('INF-101');

    await component.descargarHorario();

    const pdf = await leerPdf(control.blobs[0]);
    expect(pdf).toContain('INF-101');
    expect(pdf).not.toContain('MAT-1');
  });

  it('usa el marcador neutral y no inventa siglas cuando no hay datos', async () => {
    const control = configurarDescarga();
    const materia = crearMateriaSeleccionada({
      codigo: 'Programación I',
      nombre: 'Programación I',
      idMateria: 0,
      opciones: [{
        idDocente: 1,
        docente: '',
        paralelo: 0,
        horario: 'Lunes 08:00-10:00',
        obligatorio: false
      }]
    });

    component.materiasCrudas = [];
    component.materiasSeleccionadas = [materia];

    expect(component.codigoMateriaVisible(materia)).toBe('—');

    await component.descargarHorario();

    const pdf = await leerPdf(control.blobs[0]);
    expect(pdf).toContain('dato no disponible');
    expect(pdf).not.toContain('información no disponible');
    expect(pdf).not.toContain('MAT-1');
  });

  it('muestra error y limpia el estado si falla la creación del archivo', async () => {
    const control = configurarDescarga();
    control.crearUrl.mockImplementationOnce(() => {
      throw new Error('fallo de descarga');
    });

    component.materiasSeleccionadas = [crearMateriaSeleccionada()];
    await component.descargarHorario();

    expect(component.errorDescarga).toBe(HORARIOS_MESSAGES.DOWNLOAD_ERROR);
    expect(component.mensajeDescarga).toBe('');
    expect(component.descargandoHorario).toBe(false);
  });

  it('ignora clics repetidos mientras hay una descarga en curso', () => {
    const control = configurarDescarga();
    component.descargandoHorario = true;

    component.descargarHorario();

    expect(control.crearUrl).not.toHaveBeenCalled();
  });

  it('genera el PDF y los mensajes en inglés', async () => {
    const control = configurarDescarga();
    const languageService = TestBed.inject(LanguageService);
    languageService.setLanguage('en');
    component.materiasSeleccionadas = [crearMateriaSeleccionada()];

    await component.descargarHorario();

    const pdf = await leerPdf(control.blobs[0]);

    expect(pdf).toContain('Academic schedule');
    expect(pdf).toContain('Page');
    expect(component.mensajeDescarga).toBe(HORARIOS_MESSAGES_EN.DOWNLOAD_SUCCESS);
  });
});
