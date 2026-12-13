import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { TimeoutError } from 'rxjs';

import { APP_CONFIG } from '../config/app-config';
import { ErrorAuth, RegistroRequest, RegistroResponse } from '../models/registrar';
import { AuthService, mapearErrorHttp } from './auth.service';

// El servicio hace peticiones HTTP reales: las pruebas usan HttpTestingController
// (no un mock propio) para interceptar esas peticiones.
describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  const url = `${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.AUTH_REGISTER}`;

  const datos: RegistroRequest = {
    nombre: 'Ana Torres',
    carrera: 'Ingeniería de Sistemas',
    correoElectronico: 'ana.torres@ucb.edu.bo',
    contrasena: 'secreta1',
    telefono: '71234567'
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it.each(['solicitar', 'confirmar'] as const)('recovery %s uses the public JSON contract without session headers', paso => {
    const solicitud = { correoElectronico: 'ana@ucb.edu.bo' };
    const confirmacion = { token: 'test-only', nuevaContrasena: 'NuevaClave1!', confirmarNuevaContrasena: 'NuevaClave1!' };
    const respuesta = { mensaje: 'OK' };
    const next = vi.fn();
    const observable = paso === 'solicitar'
      ? service.solicitarRecuperacion(solicitud)
      : service.confirmarRecuperacion(confirmacion);
    observable.subscribe(next);
    const request = http.expectOne(`${APP_CONFIG.API.BASE_URL}/estudiantes/recuperar-contrasena/${paso}`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(paso === 'solicitar' ? solicitud : confirmacion);
    expect(request.request.headers.has('Authorization')).toBe(false);
    expect(request.request.headers.get('Content-Type')).toBe('application/json');
    request.flush(respuesta);
    expect(next).toHaveBeenCalledExactlyOnceWith(respuesta);
  });

  it.each(['solicitar', 'confirmar'] as const)('recovery %s times out without retrying automatically', async paso => {
    vi.useFakeTimers();
    try {
      const error = vi.fn();
      const observable = paso === 'solicitar'
        ? service.solicitarRecuperacion({ correoElectronico: 'ana@ucb.edu.bo' })
        : service.confirmarRecuperacion({ token: 'test-only', nuevaContrasena: 'NuevaClave1!', confirmarNuevaContrasena: 'NuevaClave1!' });
      observable.subscribe({ error });
      const request = http.expectOne(`${APP_CONFIG.API.BASE_URL}/estudiantes/recuperar-contrasena/${paso}`);
      await vi.advanceTimersByTimeAsync(APP_CONFIG.TIMEOUTS.API_REQUEST);
      expect(request.cancelled).toBe(true);
      expect(error).toHaveBeenCalledExactlyOnceWith({ codigo: 'TIEMPO_AGOTADO', estado: 0 });
      http.expectNone(() => true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('envia POST de login con credenciales y JSON', () => {
    const credenciales = {
      correoElectronico: 'ana@ucb.edu.bo',
      contrasena: 'secreta1'
    };

    const siguiente = vi.fn();

    service.loginUser(credenciales).subscribe(siguiente);

    const urlLogin =
      `${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.AUTH_LOGIN}`;

    const peticion = http.expectOne({
      method: 'POST',
      url: urlLogin
    });

    expect(peticion.request.headers.get('Content-Type'))
      .toBe('application/json');

    expect(peticion.request.body).toEqual(credenciales);

    const respuesta = {
      id: 1,
      nombre: 'Ana',
      telefono: '71234567',
      correoElectronico: 'ana@ucb.edu.bo',
      carrera: 'Medicina',
      accessToken: 'token-ejemplo'
    };

    peticion.flush(respuesta);

    expect(siguiente).toHaveBeenCalledWith(respuesta);
  });

  it('accepts only a token with an unexpired JWT payload as a valid session', () => {
    const payload = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 60 }));
    service.guardarUsuario({
      id: 1, nombre: 'Ana', telefono: '71234567', correoElectronico: 'ana@ucb.edu.bo',
      carrera: 'Medicina', accessToken: `header.${payload}.signature`
    });
    expect(service.tieneSesionValida()).toBe(true);

    service.guardarUsuario({
      id: 1, nombre: 'Ana', telefono: '71234567', correoElectronico: 'ana@ucb.edu.bo',
      carrera: 'Medicina', accessToken: 'token-invalido'
    });
    expect(service.tieneSesionValida()).toBe(false);
  });

  it('sends the token on profile update and preserves it in the response', () => {
    service.guardarUsuario({
      id: 7,
      nombre: 'Ana',
      telefono: '71234567',
      correoElectronico: 'ana@ucb.edu.bo',
      carrera: 'Ingeniería',
      accessToken: 'jwt-token'
    });

    let usuarioActualizado: unknown;
    service.actualizarUsuario(7, {
      nombre: 'Ana María',
      telefono: '71234568',
      carrera: 'Medicina'
    }).subscribe(usuario => usuarioActualizado = usuario);

    const peticion = http.expectOne(`${APP_CONFIG.API.BASE_URL}/estudiantes/7`);
    expect(peticion.request.headers.get('Authorization')).toBe('Bearer jwt-token');
    peticion.flush({
      id: 7,
      nombre: 'Ana María',
      telefono: '71234568',
      correoElectronico: 'ana@ucb.edu.bo',
      carrera: 'Medicina'
    });
    expect(usuarioActualizado).toMatchObject({ accessToken: 'jwt-token', carrera: 'Medicina' });
  });

  it(`envía POST ${APP_CONFIG.API.ENDPOINTS.AUTH_REGISTER} con JSON y sin semestre`, () => {
    const siguiente = vi.fn();
    service.registerUser(datos).subscribe(siguiente);

    const peticion = http.expectOne({ method: 'POST', url });
    expect(peticion.request.headers.get('Content-Type')).toBe('application/json');
    expect(peticion.request.body).toEqual(datos);
    expect(peticion.request.body).not.toHaveProperty('semestre');

    const respuesta: RegistroResponse = {
      id: 1,
      nombre: datos.nombre,
      telefono: datos.telefono,
      correoElectronico: datos.correoElectronico,
      carrera: datos.carrera
    };
    peticion.flush(respuesta, { status: 201, statusText: 'Created' });
    expect(siguiente).toHaveBeenCalledWith(respuesta);
  });

  it('nunca imprime la contraseña en consola', () => {
    const espia = vi.spyOn(console, 'log').mockImplementation(() => {});
    service.registerUser(datos).subscribe();
    http.expectOne(url).flush({ id: 1, ...datos }, { status: 201, statusText: 'Created' });
    expect(espia).not.toHaveBeenCalledWith(expect.stringContaining('secreta1'));
    espia.mockRestore();
  });

  it('409 → CORREO_DUPLICADO', () => {
    const error = vi.fn();
    service.registerUser(datos).subscribe({ error });
    http.expectOne(url).flush('Conflicto', { status: 409, statusText: 'Conflict' });
    expect(error).toHaveBeenCalledWith({ codigo: 'CORREO_DUPLICADO', estado: 409 } satisfies ErrorAuth);
  });

  it('400 → VALIDACION, con errores por campo si el servidor los envía', () => {
    const error = vi.fn();
    service.registerUser(datos).subscribe({ error });
    http.expectOne(url).flush(
      { errores: { telefono: 'El teléfono ya está en uso.' } },
      { status: 400, statusText: 'Bad Request' }
    );
    expect(error).toHaveBeenCalledWith({
      codigo: 'VALIDACION',
      estado: 400,
      campos: { telefono: 'El teléfono ya está en uso.' }
    } satisfies ErrorAuth);
  });

  it('400 con correo ya registrado → CORREO_DUPLICADO', () => {
    const error = vi.fn();
    service.registerUser(datos).subscribe({ error });
    http.expectOne(url).flush(
      'El correo electrónico ya está registrado',
      { status: 400, statusText: 'Bad Request' }
    );
    expect(error).toHaveBeenCalledWith({
      codigo: 'CORREO_DUPLICADO',
      estado: 400
    } satisfies ErrorAuth);
  });

  it('500 → SERVIDOR', () => {
    const error = vi.fn();
    service.registerUser(datos).subscribe({ error });
    http.expectOne(url).flush('Error', { status: 500, statusText: 'Internal Server Error' });
    expect(error).toHaveBeenCalledWith({ codigo: 'SERVIDOR', estado: 500 } satisfies ErrorAuth);
  });

  it('sin red (status 0) → SIN_CONEXION', () => {
    const error = vi.fn();
    service.registerUser(datos).subscribe({ error });
    http.expectOne(url).error(new ProgressEvent('error'), { status: 0, statusText: 'Unknown Error' });
    expect(error).toHaveBeenCalledWith({ codigo: 'SIN_CONEXION', estado: 0 } satisfies ErrorAuth);
  });
  it('login convierte un error HTTP 500 en SERVIDOR', () => {
    const error = vi.fn();

    service.loginUser({
      correoElectronico: 'ana@ucb.edu.bo',
      contrasena: 'secreta1'
    }).subscribe({ error });

    const peticion = http.expectOne({
      method: 'POST',
      url: `${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.AUTH_LOGIN}`
    });

    peticion.flush('Error', {
      status: 500,
      statusText: 'Internal Server Error'
    });

    expect(error).toHaveBeenCalledWith({
      codigo: 'SERVIDOR',
      estado: 500
    });
  });

});

// La traducción de errores HTTP está probada por separado, de forma unitaria.
describe('mapearErrorHttp', () => {
  it('400 → VALIDACION, con errores por campo si el servidor los envía', () => {
    const error = new HttpErrorResponse({
      status: 400,
      error: { errores: { correoElectronico: 'Correo no permitido.', otro: 5 } }
    });
    expect(mapearErrorHttp(error)).toEqual({
      codigo: 'VALIDACION',
      estado: 400,
      campos: { correoElectronico: 'Correo no permitido.' }
    });
  });

  it('400 sin detalle por campo → VALIDACION sin campos', () => {
    const resultado = mapearErrorHttp(new HttpErrorResponse({ status: 400, error: 'Bad Request' }));
    expect(resultado).toEqual({ codigo: 'VALIDACION', estado: 400, campos: undefined });
  });

  it('400 con mensaje de correo duplicado → CORREO_DUPLICADO', () => {
    expect(mapearErrorHttp(new HttpErrorResponse({
      status: 400,
      error: 'El correo electrónico ya está registrado'
    }))).toEqual({ codigo: 'CORREO_DUPLICADO', estado: 400 });
  });

  it('409 → CORREO_DUPLICADO', () => {
    expect(mapearErrorHttp(new HttpErrorResponse({ status: 409 }))).toEqual({ codigo: 'CORREO_DUPLICADO', estado: 409 });
  });

  it('500 → SERVIDOR', () => {
    expect(mapearErrorHttp(new HttpErrorResponse({ status: 500 }))).toEqual({ codigo: 'SERVIDOR', estado: 500 });
  });

  it('status 0 (sin red o backend apagado) → SIN_CONEXION', () => {
    expect(mapearErrorHttp(new HttpErrorResponse({ status: 0 }))).toEqual({ codigo: 'SIN_CONEXION', estado: 0 });
  });

  it('TimeoutError → TIEMPO_AGOTADO', () => {
    expect(mapearErrorHttp(new TimeoutError())).toEqual({ codigo: 'TIEMPO_AGOTADO', estado: 0 });
  });

  it('cualquier otro error → SERVIDOR', () => {
    expect(mapearErrorHttp(new Error('algo raro'))).toEqual({ codigo: 'SERVIDOR', estado: 0 });
  });
});
