import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { APP_CONFIG } from '../../config/app-config';
import { routes } from '../../app.routes';
import { AuthService } from '../../services/auth.service';
import { LanguageService } from '../../services/language.service';
import { RECUPERAR_MESSAGES as M } from '../../strings/recuperar-contrasena/recuperar-contrasena.messages';
import { RECUPERAR_MESSAGES_EN as EN } from '../../strings/recuperar-contrasena/recuperar-contrasena-ingles.messages';
import { ResetPassword } from './reset-password';
import { RECUPERACION_ICONS } from '../recuperar-contrasena/recuperacion-icons.constants';

describe('HU-56 Restablecer contraseña', () => {
  let fixture: ComponentFixture<ResetPassword>;
  let component: ResetPassword;
  let http: HttpTestingController;
  let root: HTMLElement;
  const url = `${APP_CONFIG.API.BASE_URL}${APP_CONFIG.API.ENDPOINTS.AUTH_CONFIRMAR_RECUPERACION}`;
  const datos = {
    token: 'test-recovery-token',
    nuevaContrasena: 'NuevaClave1!',
    confirmarNuevaContrasena: 'NuevaClave1!',
  };
  const submit = () => root.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const error = () => root.querySelector('.login__error-general')?.textContent?.trim();
  function llenar(valores = datos) {
    for (const [nombre, valor] of Object.entries(valores).filter(([key]) => key !== 'token')) {
      const input = root.querySelector<HTMLInputElement>(`#${nombre}`)!;
      input.value = valor;
      input.dispatchEvent(new Event('input'));
      input.dispatchEvent(new Event('blur'));
    }
    fixture.detectChanges();
  }
  function enviar() {
    root.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();
  }

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [ResetPassword],
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting(),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap({ token: datos.token }) } } }],
    }).compileComponents();
    TestBed.inject(LanguageService).setLanguage('es');
    fixture = TestBed.createComponent(ResetPassword);
    component = fixture.componentInstance;
    http = TestBed.inject(HttpTestingController);
    root = fixture.nativeElement;
    fixture.detectChanges();
  });
  afterEach(() => {
    http.verify();
    localStorage.clear();
  });

  it('preserves SVG paths, localized toggle labels and per-field accessible descriptions', () => {
    expect(Array.from(root.querySelectorAll('.login__feature path'), path => path.getAttribute('d')))
      .toEqual([RECUPERACION_ICONS.MATERIAL_BOOK, RECUPERACION_ICONS.MATERIAL_SPINE, RECUPERACION_ICONS.PROFILE_CAP, RECUPERACION_ICONS.PROFILE_BASE]);
    const toggle = root.querySelector<HTMLButtonElement>('.login__language-toggle')!;
    expect(toggle.textContent?.trim()).toBe('EN');
    toggle.click();
    component.formulario.markAllAsTouched();
    fixture.detectChanges();
    expect(toggle.textContent?.trim()).toBe('ES');
    expect(root.querySelector('#nuevaContrasena')?.getAttribute('aria-describedby')).toBe('password-hint nuevaContrasena-error');
    expect(root.querySelector('#confirmarNuevaContrasena')?.getAttribute('aria-describedby')).toBe('confirmarNuevaContrasena-error');
    const visibility = root.querySelector<HTMLButtonElement>('.login__mostrar-contrasena')!;
    expect(visibility.getAttribute('aria-label')).toBe('Show password: ' + EN.PASSWORD);
    expect(visibility.querySelector('path')?.getAttribute('d')).toBe(RECUPERACION_ICONS.PASSWORD_HIDDEN);
    visibility.click();
    fixture.detectChanges();
    expect(visibility.querySelector('path')?.getAttribute('d')).toBe(RECUPERACION_ICONS.PASSWORD_VISIBLE);
    expect(visibility.querySelector('circle')?.getAttribute('r')).toBe('3');
    expect(visibility.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(visibility.getAttribute('aria-label')).toBe('Hide password: ' + EN.PASSWORD);
  });

  it('renderiza título, dos campos y acciones', () => {
    expect(root.querySelector('h1')?.textContent).toBe(M.RESET_TITLE);
    expect(root.querySelectorAll('input')).toHaveLength(2);
    expect(submit().textContent).toContain(M.RESET_SUBMIT);
    expect(root.querySelector('a[routerLink="/login"]')?.getAttribute('href')).toBe('/login');
  });

  it.each([
    ['nuevaContrasena', '', M.REQUIRED_PASSWORD],
    ['nuevaContrasena', 'Aa1!', M.MIN_LENGTH],
    ['nuevaContrasena', 'nuevaclave1!', M.UPPERCASE],
    ['nuevaContrasena', 'NuevaClave!', M.NUMBER],
    ['nuevaContrasena', 'NuevaClave1', M.SPECIAL],
    ['nuevaContrasena', 'NuevaClave1 ', M.SPECIAL],
    ['confirmarNuevaContrasena', '', M.REQUIRED_CONFIRM],
    ['confirmarNuevaContrasena', 'OtraClave1!', M.MISMATCH],
  ] as const)('valida %s = %s y bloquea el request', (campo, valor, mensaje) => {
    llenar({ ...datos, [campo]: valor });
    enviar();
    expect(component.formulario.invalid).toBe(true);
    expect(component.mensajeError(campo)).toBe(mensaje);
    expect(root.textContent).toContain(mensaje);
    http.expectNone(url);
  });

  it('valida de nuevo la coincidencia al cambiar la nueva contraseña', () => {
    llenar();
    component.formulario.controls.nuevaContrasena.setValue('OtraClave1!');
    expect(component.mensajeError('confirmarNuevaContrasena')).toBe(M.MISMATCH);
    component.formulario.controls.confirmarNuevaContrasena.setValue('OtraClave1!');
    expect(component.formulario.valid).toBe(true);
    expect(component.mensajeError('confirmarNuevaContrasena')).toBeNull();
  });

  it('acepta formulario válido y envía el contrato JSON al endpoint configurado', () => {
    const service = vi.spyOn(TestBed.inject(AuthService), 'confirmarRecuperacion');
    llenar();
    enviar();
    expect(component.formulario.valid).toBe(true);
    expect(service).toHaveBeenCalledExactlyOnceWith(datos);
    const request = http.expectOne({ method: 'POST', url });
    expect(request.request.body).toEqual(datos);
    expect(request.request.headers.get('Content-Type')).toBe('application/json');
    request.flush({ mensaje: 'Contraseña actualizada correctamente.' });
  });

  it('muestra loading, deshabilita botón y evita envíos duplicados', () => {
    llenar();
    enviar();
    expect(component.enviando()).toBe(true);
    expect(submit().disabled).toBe(true);
    expect(submit().textContent).toContain(M.RESET_LOADING);
    expect(root.querySelector('form')?.getAttribute('aria-busy')).toBe('true');
    enviar();
    const request = http.expectOne(url);
    request.flush(null);
  });

  it('muestra éxito, limpia contraseñas y permite volver sin iniciar sesión', () => {
    const auth = TestBed.inject(AuthService);
    const guardar = vi.spyOn(auth, 'guardarUsuario');
    llenar();
    enviar();
    http.expectOne(url).flush(null);
    fixture.detectChanges();
    expect(component.enviando()).toBe(false);
    expect(root.querySelector('[role="status"]')?.textContent).toContain(M.RESET_SUCCESS);
    expect(root.querySelector('form')).toBeNull();
    expect(component.formulario.controls.nuevaContrasena.value).toBe('');
    expect(component.formulario.controls.confirmarNuevaContrasena.value).toBe('');
    expect(root.querySelector('a')?.getAttribute('href')).toBe('/login');
    expect(guardar).not.toHaveBeenCalled();
    component.enviar();
    http.expectNone(url);
  });

  it.each([
    [500, M.SERVER],
  ])('muestra error HTTP %s comprensible y permite reintentar', (estado, mensaje) => {
    llenar();
    enviar();
    http.expectOne(url).flush({ stack: 'DETALLE_TECNICO' }, { status: estado as number, statusText: 'Error' });
    fixture.detectChanges();
    expect(error()).toBe(mensaje);
    expect(root.textContent).not.toContain('DETALLE_TECNICO');
    expect(component.enviando()).toBe(false);
    expect(submit().disabled).toBe(false);
    enviar();
    http.expectOne(url).flush(null);
    fixture.detectChanges();
    expect(error()).toBeUndefined();
    expect(component.exito()).toBe(true);
  });

  it('maneja errores de red', () => {
    llenar();
    enviar();
    http.expectOne(url).error(new ProgressEvent('error'));
    fixture.detectChanges();
    expect(error()).toBe(M.CONNECTION);
    expect(submit().disabled).toBe(false);
  });

  it('muestra y oculta ambas contraseñas con controles accesibles independientes', () => {
    const buttons = root.querySelectorAll<HTMLButtonElement>('.login__mostrar-contrasena');
    const password = root.querySelector<HTMLInputElement>('#nuevaContrasena')!;
    const confirm = root.querySelector<HTMLInputElement>('#confirmarNuevaContrasena')!;
    expect(password.type).toBe('password');
    expect(confirm.type).toBe('password');
    buttons[0].click();
    fixture.detectChanges();
    expect(password.type).toBe('text');
    expect(confirm.type).toBe('password');
    expect(buttons[0].getAttribute('aria-label')).toContain('Ocultar');
    buttons[1].click();
    fixture.detectChanges();
    expect(confirm.type).toBe('text');
    buttons[0].click();
    buttons[1].click();
    fixture.detectChanges();
    expect(password.type).toBe('password');
    expect(confirm.type).toBe('password');
  });

  it('updates language for form and validation', () => {
    root.querySelector<HTMLButtonElement>('.login__language-toggle')!.click();
    component.enviar();
    fixture.detectChanges();
    expect(root.querySelector('h1')?.textContent).toBe(EN.RESET_TITLE);
    expect(root.textContent).toContain(EN.REQUIRED_PASSWORD);
    expect(root.textContent).toContain(EN.REQUIRED_CONFIRM);
  });

  it.each([
    'El enlace de recuperaci?n es inv?lido o ha expirado',
    'El enlace de recuperaci?n ya fue utilizado o ha sido invalidado',
  ])('rejects backend link failure: %s', message => {
    llenar();
    enviar();
    http.expectOne(url).flush(message, {status: 400, statusText: 'Bad Request'});
    fixture.detectChanges();
    expect(root.querySelector('form')).toBeNull();
    expect(root.querySelector('[role="alert"]')?.textContent).toBe(M.INVALID_LINK);
    expect(component.exito()).toBe(false);
    expect(component.formulario.controls.nuevaContrasena.value).toBe('');
    expect(root.querySelector('a[routerLink="/recuperar-contrasena"]')).not.toBeNull();
    component.enviar();
    http.expectNone(url);
  });

  it('hides form and prevents HTTP without a recovery token', () => {
    Object.defineProperty(TestBed.inject(ActivatedRoute).snapshot, 'queryParamMap', { value: convertToParamMap({}) });
    const missing = TestBed.createComponent(ResetPassword);
    missing.detectChanges();
    expect(missing.nativeElement.querySelector('form')).toBeNull();
    expect(missing.nativeElement.textContent).toContain(M.INVALID_LINK);
    missing.componentInstance.enviar();
    http.expectNone(url);
    missing.destroy();
  });

  it('cancela el request al salir de la pantalla', () => {
    llenar();
    enviar();
    const request = http.expectOne(url);
    fixture.destroy();
    expect(request.cancelled).toBe(true);
  });

});
