import { TestBed } from '@angular/core/testing';
import { HttpHeaders } from '@angular/common/http';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { ApiService } from './api';
import { APP_CONFIG } from '../config/app-config';

describe('Api', () => {
  let service: ApiService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ApiService);
  });

  it('conserva los prerequisitos de la respuesta de materias', () => {
    const respuesta = [{
      id: 1, codigo: 'sis-112', nombre: 'programación i',
      carrera: 'ingeniería en sistemas', semestre: 2, prerequisitos: ['sis-111']
    }];
    service.obtenerMaterias().subscribe(materias => expect(materias).toEqual(respuesta));
    TestBed.inject(HttpTestingController)
      .expectOne({ method: 'GET', url: 'https://tallersisinfoproyect.onrender.com/api/materias' })
      .flush(respuesta);
  });

  it('obtiene los resúmenes persistidos de materias desde el endpoint configurado', () => {
    const respuesta = [{ materiaId: 14, resumen: 'Álgebra y lógica.', estadoNuevaActualizacionCalificacion: false }];
    service.obtenerResumenesMaterias().subscribe(resumenes => expect(resumenes).toEqual(respuesta));
    const peticion = TestBed.inject(HttpTestingController).expectOne(
      `${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.RESUMENES_MATERIAS}`
    );
    expect(peticion.request.method).toBe('GET');
    peticion.flush(respuesta);
  });

  it('actualiza los resúmenes únicamente al invocar el método POST configurado', () => {
    const respuesta = {
      materiasPendientes: 2,
      materiasActualizadas: 1,
      materiasSinTextosValidos: 0,
      materiasConError: 1,
      errores: ['Error de prueba'],
    };
    service.actualizarResumenesMaterias().subscribe(resultado => expect(resultado).toEqual(respuesta));
    const peticion = TestBed.inject(HttpTestingController).expectOne(
      `${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.ACTUALIZAR_RESUMENES_MATERIAS}`
    );
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toBeNull();
    peticion.flush(respuesta);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('descarga un material como Blob desde el endpoint configurado', () => {
    const archivo = new Blob(['contenido'], { type: 'application/pdf' });
    service.descargarMaterial(37).subscribe(respuesta => {
      expect(respuesta.body).toBe(archivo);
      expect(respuesta.headers.get('Content-Disposition')).toBe('attachment; filename="apuntes.pdf"');
    });

    const peticion = TestBed.inject(HttpTestingController).expectOne(
      `${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.MATERIALES}/37/descargar`
    );
    expect(peticion.request.method).toBe('GET');
    expect(peticion.request.responseType).toBe('blob');
    peticion.flush(archivo, {
      headers: new HttpHeaders({ 'Content-Disposition': 'attachment; filename="apuntes.pdf"' })
    });
  });

  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('conserva la respuesta vacía de GET /api/materias sin sustituirla por datos demo', () => {
    service.obtenerMaterias().subscribe(materias => expect(materias).toEqual([]));
    TestBed.inject(HttpTestingController)
      .expectOne({ method: 'GET', url: 'https://tallersisinfoproyect.onrender.com/api/materias' }).flush([]);
  });

  it('envía solo el parámetro nombre, conservando acentos y caracteres especiales', () => {
    const nombre = 'Programación & Diseño + I';
    service.obtenerMaterias(`  ${nombre}  `).subscribe();
    const peticion = TestBed.inject(HttpTestingController).expectOne(req =>
      req.url === 'https://tallersisinfoproyect.onrender.com/api/materias' && req.params.get('nombre') === nombre);
    expect(peticion.request.method).toBe('GET');
    expect(peticion.request.params.keys()).toEqual(['nombre']);
    expect(peticion.request.urlWithParams).toContain('%26');
    expect(peticion.request.urlWithParams).toContain('%2B');
    peticion.flush([]);
  });

  it('omite el parámetro nombre cuando se limpia la búsqueda', () => {
    service.obtenerMaterias('   ').subscribe();
    const peticion = TestBed.inject(HttpTestingController)
      .expectOne({ method: 'GET', url: 'https://tallersisinfoproyect.onrender.com/api/materias' });
    expect(peticion.request.params.keys()).toEqual([]);
    peticion.flush([]);
  });

  it('combina nombre y carrera conservando caracteres especiales y recortando espacios', () => {
    service.obtenerMaterias('  Diseño  ', '  Administración & Gestión + I  ').subscribe();
    const peticion = TestBed.inject(HttpTestingController).expectOne(req =>
      req.url === 'https://tallersisinfoproyect.onrender.com/api/materias' &&
      req.params.get('nombre') === 'Diseño' &&
      req.params.get('carrera') === 'Administración & Gestión + I');
    expect(peticion.request.params.keys()).toEqual(['nombre', 'carrera']);
    expect(peticion.request.urlWithParams).toContain('%26');
    expect(peticion.request.urlWithParams).toContain('%2B');
    peticion.flush([]);
  });

  it('omite ambos parámetros cuando se selecciona Todas y el nombre está vacío', () => {
    service.obtenerMaterias('   ', '   ').subscribe();
    const peticion = TestBed.inject(HttpTestingController).expectOne('https://tallersisinfoproyect.onrender.com/api/materias');
    expect(peticion.request.params.keys()).toEqual([]);
    peticion.flush([]);
  });

  it('elimina espacios adicionales del término antes de enviarlo', () => {
    service.obtenerMaterias('  Introducción   a   la programación  ').subscribe();
    const peticion = TestBed.inject(HttpTestingController).expectOne(req =>
      req.url === 'https://tallersisinfoproyect.onrender.com/api/materias' &&
      req.params.get('nombre') === 'Introducción a la programación');
    peticion.flush([]);
  });

  it('obtiene las carreras desde el endpoint configurado', () => {
    const carreras = ['Ingeniería Civil', 'Ingeniería de Sistemas'];
    service.obtenerCarreras().subscribe(respuesta => expect(respuesta).toEqual(carreras));
    TestBed.inject(HttpTestingController)
      .expectOne({ method: 'GET', url: 'https://tallersisinfoproyect.onrender.com/api/materias/carreras' })
      .flush(carreras);
  });

  it('comprueba la conexión real de la base de datos mediante el endpoint de salud', () => {
    service.checkDatabase().subscribe(respuesta => expect(respuesta).toEqual({ status: 'UP' }));
    TestBed.inject(HttpTestingController)
      .expectOne({ method: 'GET', url: 'https://tallersisinfoproyect.onrender.com/api/health/database' })
      .flush({ status: 'UP' });
  });
});
