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
import { materiasTreeGuard } from './guards/materias-tree.guard';
import { MisMateriales } from './pages/mis-materiales/mis-materiales';
import { MateriasAprobadasComponent } from './pages/materias-aprobadas/materias-aprobadas.component';

const testStorageValues = new Map<string, string>();
const testLocalStorage = {
  get length() {
    return testStorageValues.size;
  },
  clear() {
    testStorageValues.clear();
  },
  getItem(key: string) {
    return testStorageValues.get(String(key)) ?? null;
  },
  key(index: number) {
    return Array.from(testStorageValues.keys())[index] ?? null;
  },
  removeItem(key: string) {
    testStorageValues.delete(String(key));
  },
  setItem(key: string, value: string) {
    testStorageValues.set(String(key), String(value));
  },
} satisfies Pick<Storage, 'length' | 'clear' | 'getItem' | 'key' | 'removeItem' | 'setItem'>;

beforeEach(() => {
  testStorageValues.clear();
  vi.stubGlobal('localStorage', testLocalStorage);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('HU-62 límites de carga de rutas', () => {
  it('no duplica rutas y conserva el comodín al final', () => {
    const paths = routes.map(route => route.path);
    expect(new Set(paths).size).toBe(paths.length);
    expect(routes.at(-1)).toEqual({ path: '**', redirectTo: 'home' });
  });

  it.each(routes.filter(route => !route.redirectTo).map(route => [route.path, route]))(
    'carga /%s bajo demanda sin referencia estática al componente',
    async (_path, route) => {
      expect(route.component).toBeUndefined();
      expect(route.loadComponent).toBeTypeOf('function');
      expect(await route.loadComponent!()).toBeTypeOf('function');
    },
  );

  it('reutiliza el componente descargado al volver a una ruta pública', async () => {
    const login = routes.find(route => route.path === 'login')!;
    const recovery = routes.find(route => route.path === 'recuperar-contrasena')!;
    const loadLogin = vi.fn(login.loadComponent!);
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([
        { path: 'login', loadComponent: loadLogin },
        { path: 'recuperar-contrasena', loadComponent: recovery.loadComponent },
      ])],
    });
    const harness = await RouterTestingHarness.create('/login');
    await harness.navigateByUrl('/recuperar-contrasena');
    await harness.navigateByUrl('/login');
    expect(loadLogin).toHaveBeenCalledOnce();
    expect(harness.routeDebugElement?.componentInstance).toBeInstanceOf(Login);
    TestBed.inject(HttpTestingController).expectNone(() => true);
  });

  it('cancela las consultas del detalle cuando se abandona la ruta', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter(routes)],
    });
    const auth = TestBed.inject(AuthService);
    const payload = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 }));
    auth.guardarUsuario({
      id: 41, nombre: 'Prueba', carrera: 'Sistemas', telefono: '71234567',
      correoElectronico: 'prueba@ucb.edu.bo', accessToken: `header.${payload}.signature`,
    });
    const http = TestBed.inject(HttpTestingController);
    try {
      const harness = await RouterTestingHarness.create('/materias/1');
      http.expectOne(request => request.url.endsWith('/materias')).flush([{
        id: 1, codigo: 'SIS-121', nombre: 'Sistemas', carrera: 'Sistemas', semestre: 1,
      }]);
      const pending = http.match(() => true);
      expect(pending.length).toBeGreaterThan(0);
      await harness.navigateByUrl('/login');
      expect(pending.every(request => request.cancelled)).toBe(true);
      http.verify();
    } finally {
      auth.cerrarSesion();
    }
  });
});

describe('Rutas de Administración', () => {
  it('protege la página general y conserva la ruta anterior como redirección', async () => {
    const rutaAdmin = routes.find(route => route.path === 'administracion');
    const rutaAnterior = routes.find(route => route.path === 'administracion/solicitudes-ayudante');

    expect(await rutaAdmin!.loadComponent!()).toBe(AdminComponent);
    expect(rutaAdmin?.canActivate).toContain(adminGuard);
    expect(rutaAnterior?.redirectTo).toBe('/administracion');
    expect(rutaAnterior?.pathMatch).toBe('full');
    expect(rutaAdmin?.pathMatch).toBe('full');
  });
});

describe('Ruta de Mis materiales', () => {
  it('registra la pantalla protegida por autenticación', async () => {
    const ruta = routes.find(route => route.path === 'mis-materiales');

    expect(await ruta!.loadComponent!()).toBe(MisMateriales);
    expect(ruta?.canActivate).toContain(authGuard);
  });
});

describe('Ruta de Mis materias', () => {
  it('registra la pantalla protegida por autenticación', async () => {
    const ruta = routes.find(route => route.path === 'materias-aprobadas');

    expect(await ruta!.loadComponent!()).toBe(MateriasAprobadasComponent);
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

  it('conserva los guards de autenticación y de disponibilidad del árbol en Home', () => {
    expect(routes.find(route => route.path === 'home')?.canActivate)
      .toEqual([authGuard, materiasTreeGuard]);
  });

  it('mantiene públicas las pantallas de acceso', () => {
    for (const path of ['', 'registro', 'login', 'recuperar-contrasena', 'reset-password']) {
      const ruta = routes.find(route => route.path === path);

      expect(ruta).toBeDefined();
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
