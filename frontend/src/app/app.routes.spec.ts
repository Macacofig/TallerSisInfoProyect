import { Location } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { routes } from './app.routes';
import { AuthService } from './services/auth.service';
import { APP_CONFIG } from './config/app-config';
import { MiActividadComponent } from './pages/mi-actividad/mi-actividad.component';
import { Login } from './pages/login/login';
import { AdminComponent } from './pages/admin/admin.component';
import { adminGuard } from './guards/admin.guard';
import { authGuard } from './guards/auth.guard';
import { MisMateriales } from './pages/mis-materiales/mis-materiales';
import { MateriasAprobadasComponent } from './pages/materias-aprobadas/materias-aprobadas.component';

describe('Rutas de Administración', () => {
  it('protege la página general y conserva la ruta anterior como redirección', () => {
    const rutaAdmin = routes.find(route => route.path === 'administracion');
    const rutaAnterior = routes.find(route => route.path === 'administracion/solicitudes-ayudante');

    expect(rutaAdmin?.component).toBe(AdminComponent);
    expect(rutaAdmin?.canActivate).toContain(adminGuard);
    expect(rutaAnterior?.redirectTo).toBe('/administracion');
  });
});

describe('Ruta de Mis materiales', () => {
  it('registra la pantalla protegida por autenticación', () => {
    const ruta = routes.find(route => route.path === 'mis-materiales');

    expect(ruta?.component).toBe(MisMateriales);
    expect(ruta?.canActivate).toContain(authGuard);
  });
});

describe('Ruta de Mis materias', () => {
  it('registra la pantalla protegida por autenticación', () => {
    const ruta = routes.find(route => route.path === 'materias-aprobadas');

    expect(ruta?.component).toBe(MateriasAprobadasComponent);
    expect(ruta?.canActivate).toContain(authGuard);
  });
});

describe('Rutas protegidas', () => {
  it.each(['home', 'materias', 'horarios', 'materias/:materiaId', 'perfil', 'mi-actividad', 'mis-materiales', 'materias-aprobadas'])(
    'exige autenticación en /%s',
    (path) => {
      const ruta = routes.find(route => route.path === path);

      expect(ruta?.canActivate).toContain(authGuard);
    }
  );

  it('mantiene públicas las pantallas de acceso', () => {
    for (const path of ['', 'registro', 'login', 'recuperar-contrasena', 'reset-password']) {
      const ruta = routes.find(route => route.path === path);

      expect(ruta?.canActivate).toBeUndefined();
    }
  });
});

describe('Rutas desconocidas', () => {
  beforeEach(() => {
    localStorage.removeItem('usuario');
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()]
    });
  });

  it.each(['/cursos', '/ruta-inexistente'])(
    'redirige %s al login cuando no hay credenciales',
    async (url) => {
      const harness = await RouterTestingHarness.create(url);

      expect(TestBed.inject(Router).url).toBe('/login');
      expect(harness.routeDebugElement?.componentInstance).toBeInstanceOf(Login);
    }
  );
});

describe('Ruta de Mi actividad', () => {
  let auth: AuthService;
  let http: HttpTestingController;
  const url = `${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.ACTIVIDAD_ESTUDIANTE}/estudiante/41`;

  beforeEach(() => {
    localStorage.removeItem('usuario');
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()]
    });
    auth = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    auth.cerrarSesion();
    http.verify();
  });

  function iniciarSesion(vigencia = 3600): void {
    const payload = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + vigencia }));
    auth.guardarUsuario({
      id: 41, nombre: 'Lucía', carrera: 'Sistemas', telefono: '71234567',
      correoElectronico: 'lucia@test.invalid', accessToken: `header.${payload}.signature`
    });
  }

  it.each(['ausente', 'vencida'])('redirige al login con sesión %s sin consultar actividad', async sesion => {
    if (sesion === 'vencida') iniciarSesion(-60);
    const harness = await RouterTestingHarness.create('/mi-actividad');
    expect(TestBed.inject(Router).url).toBe('/login');
    expect(harness.routeDebugElement?.componentInstance).toBeInstanceOf(Login);
    http.expectNone(() => true);
  });

  it('permite consultar con sesión válida y cancela la consulta al navegar fuera', async () => {
    iniciarSesion();
    const harness = await RouterTestingHarness.create('/mi-actividad');
    expect(TestBed.inject(Router).url).toBe('/mi-actividad');
    expect(harness.routeDebugElement?.componentInstance).toBeInstanceOf(MiActividadComponent);
    const request = http.expectOne(url);
    expect(request.request.method).toBe('GET');
    await harness.navigateByUrl('/login');
    expect(request.cancelled).toBe(true);
  });
});

describe('HU-56 public recovery route', () => {
  it('opens the email link without a session, removes token from address and navigates to login', async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()]
    });
    const harness = await RouterTestingHarness.create('/reset-password?token=test-only');
    expect(harness.routeNativeElement?.querySelectorAll('input')).toHaveLength(2);
    expect(APP_CONFIG.ROUTES.SIN_LAYOUT).toContain('/reset-password');
    expect(TestBed.inject(Location).path()).not.toContain('token=');
    TestBed.inject(HttpTestingController).expectNone(() => true);
    harness.routeNativeElement!.querySelector<HTMLAnchorElement>('a[routerLink="/login"]')!.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/login');
  });
});
