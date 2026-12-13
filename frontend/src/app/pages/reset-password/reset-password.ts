import { Location } from '@angular/common';
import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { LanguageService } from '../../services/language.service';
import { FeatureToggleService } from '../../services/feature-toggle.service';
import { ErrorAuth } from '../../models/registrar';
import { contrasenaValida } from '../registro/registro.validators';
import { LOGIN_MESSAGES } from '../../strings/login/login.messages';
import { LOGIN_MESSAGES_EN } from '../../strings/login/login-ingles.messages';
import { RECUPERAR_MESSAGES } from '../../strings/recuperar-contrasena/recuperar-contrasena.messages';
import { RECUPERAR_MESSAGES_EN } from '../../strings/recuperar-contrasena/recuperar-contrasena-ingles.messages';
import { mapearErrorRecuperacion } from '../../utils/recuperacion-error.utils';
import { RECUPERACION_ICONS } from '../recuperar-contrasena/recuperacion-icons.constants';

type Campo = 'nuevaContrasena' | 'confirmarNuevaContrasena';
type Mensaje = keyof typeof RECUPERAR_MESSAGES;

interface VistaCampo {
  etiqueta: string;
  visible: boolean;
  tipo: 'text' | 'password';
  error: string | null;
  ayuda: string | null;
  descripcion: string;
  etiquetaVisibilidad: string;
}

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './reset-password.html',
  styleUrls: ['../login/login.css', '../recuperar-contrasena/recuperar-contrasena.css'],
})
export class ResetPassword {
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);
  readonly languageService = inject(LanguageService);
  readonly featureToggleService = inject(FeatureToggleService);
  readonly ICONS = RECUPERACION_ICONS;
  readonly enviando = signal(false);
  readonly exito = signal(false);
  readonly errorGeneral = signal<Mensaje | null>(null);
  readonly mostrarContrasena = signal(false);
  readonly mostrarConfirmacion = signal(false);
  private token = inject(ActivatedRoute).snapshot.queryParamMap.get('token')?.trim() ?? '';
  readonly enlaceRechazado = signal(!this.token);

  constructor() {
    // Keep the recovery token only in component memory, never in history/storage.
    const location = inject(Location);
    location.replaceState(location.path().split(/[?#]/)[0] || '/reset-password');
    this.destroyRef.onDestroy(() => { this.token = ''; });
  }

  private readonly configuracionCampos = {
    nuevaContrasena: { etiqueta: 'PASSWORD', requerido: 'REQUIRED_PASSWORD', ayuda: 'password-hint', visible: this.mostrarContrasena },
    confirmarNuevaContrasena: { etiqueta: 'CONFIRM', requerido: 'REQUIRED_CONFIRM', ayuda: null, visible: this.mostrarConfirmacion },
  } as const;

  vistaCampo(campo: Campo): VistaCampo {
    const configuracion = this.configuracionCampos[campo];
    const visible = configuracion.visible();
    const error = this.mensajeError(campo);
    const etiqueta = this.MESSAGES[configuracion.etiqueta];
    return {
      etiqueta,
      visible,
      tipo: visible ? 'text' : 'password',
      error,
      ayuda: configuracion.ayuda,
      descripcion: [configuracion.ayuda, error ? campo + '-error' : null].filter(Boolean).join(' '),
      etiquetaVisibilidad: (visible ? this.BRAND.HIDE_PASSWORD : this.BRAND.SHOW_PASSWORD) + ': ' + etiqueta,
    };
  }

  alternarVisibilidad(campo: Campo): void {
    this.configuracionCampos[campo].visible.update(visible => !visible);
  }

  readonly campos = ['nuevaContrasena', 'confirmarNuevaContrasena'] as const;

  get idiomaBoton(): string {
    return this.languageService.isEnglish() ? 'ES' : 'EN';
  }

  get textoBoton(): string {
    return this.enviando() ? this.MESSAGES.RESET_LOADING : this.MESSAGES.RESET_SUBMIT;
  }

  get MESSAGES() {
    return this.languageService.getMessages(RECUPERAR_MESSAGES, RECUPERAR_MESSAGES_EN);
  }
  get BRAND() {
    return this.languageService.getMessages(LOGIN_MESSAGES, LOGIN_MESSAGES_EN);
  }

  readonly formulario = this.fb.group({
    nuevaContrasena: ['', [Validators.required, contrasenaValida]],
    confirmarNuevaContrasena: ['', Validators.required],
  }, {
    validators: grupo => grupo.get('nuevaContrasena')?.value === grupo.get('confirmarNuevaContrasena')?.value
      ? null : { noCoinciden: true },
  });

  mensajeError(campo: Campo): string | null {
    const control = this.formulario.controls[campo];
    if (!control.touched) return null;
    if (control.hasError('required')) {
      return this.MESSAGES[this.configuracionCampos[campo].requerido];
    }
    const errores = {
      passwordMinLength: 'MIN_LENGTH', passwordUppercase: 'UPPERCASE',
      passwordNumber: 'NUMBER', passwordSpecial: 'SPECIAL',
    } as const;
    for (const [error, mensaje] of Object.entries(errores)) {
      if (control.hasError(error)) return this.MESSAGES[mensaje];
    }
    if (campo === 'confirmarNuevaContrasena' && this.formulario.hasError('noCoinciden')) {
      return this.MESSAGES.MISMATCH;
    }
    return null;
  }

  enviar(): void {
    if (this.enviando() || this.exito() || this.enlaceRechazado()) return;
    this.errorGeneral.set(null);
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.authService.confirmarRecuperacion({ token: this.token, ...this.formulario.getRawValue() })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.enviando.set(false);
          this.exito.set(true);
          this.limpiarFormulario();
        },
        error: (error: ErrorAuth) => this.manejarError(error),
      });
  }

  private manejarError(error: ErrorAuth): void {
    this.enviando.set(false);
    if ([400, 401, 403, 404, 409, 410].includes(error.estado)) {
      // The API groups invalid/expired and used/invalidated links.
      this.enlaceRechazado.set(true);
      this.limpiarFormulario();
      return;
    }
    this.errorGeneral.set(mapearErrorRecuperacion(error));
  }

  private limpiarFormulario(): void {
    this.token = '';
    this.formulario.reset();
    this.mostrarContrasena.set(false);
    this.mostrarConfirmacion.set(false);
  }
}
