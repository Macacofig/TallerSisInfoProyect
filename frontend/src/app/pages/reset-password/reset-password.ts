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

type Campo = 'nuevaContrasena' | 'confirmarNuevaContrasena';
type Mensaje = keyof typeof RECUPERAR_MESSAGES;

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

  readonly campos = ['nuevaContrasena', 'confirmarNuevaContrasena'] as const;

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
      return this.MESSAGES[campo === 'nuevaContrasena' ? 'REQUIRED_PASSWORD' : 'REQUIRED_CONFIRM'];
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
          this.token = '';
          this.formulario.reset();
          this.mostrarContrasena.set(false);
          this.mostrarConfirmacion.set(false);
        },
        error: (error: ErrorAuth) => {
          this.enviando.set(false);
          if ([400, 401, 403, 404, 409, 410].includes(error.estado)) {
            // The API groups invalid/expired and used/invalidated links.
            this.enlaceRechazado.set(true);
            this.token = '';
            this.formulario.reset();
            this.mostrarContrasena.set(false);
            this.mostrarConfirmacion.set(false);
          } else {
            this.errorGeneral.set(error.codigo === 'SIN_CONEXION' ? 'CONNECTION'
              : error.codigo === 'TIEMPO_AGOTADO' ? 'TIMEOUT' : 'SERVER');
          }
        },
      });
  }
}
