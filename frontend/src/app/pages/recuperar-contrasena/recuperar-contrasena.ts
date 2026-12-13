import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { LanguageService } from '../../services/language.service';
import { FeatureToggleService } from '../../services/feature-toggle.service';
import { ErrorAuth } from '../../models/registrar';
import { correoValido, correoUcb, requeridoSinEspacios } from '../registro/registro.validators';
import { LOGIN_MESSAGES } from '../../strings/login/login.messages';
import { LOGIN_MESSAGES_EN } from '../../strings/login/login-ingles.messages';
import { RECUPERAR_MESSAGES } from '../../strings/recuperar-contrasena/recuperar-contrasena.messages';
import { RECUPERAR_MESSAGES_EN } from '../../strings/recuperar-contrasena/recuperar-contrasena-ingles.messages';
import { mapearErrorRecuperacion } from '../../utils/recuperacion-error.utils';
import { RECUPERACION_ICONS } from './recuperacion-icons.constants';

type Campo = 'correoElectronico';
type Mensaje = keyof typeof RECUPERAR_MESSAGES;

@Component({
  selector: 'app-recuperar-contrasena',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './recuperar-contrasena.html',
  styleUrls: ['../login/login.css', './recuperar-contrasena.css'],
})
export class RecuperarContrasena {
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(NonNullableFormBuilder);
  readonly languageService = inject(LanguageService);
  readonly featureToggleService = inject(FeatureToggleService);
  readonly ICONS = RECUPERACION_ICONS;
  readonly enviando = signal(false);
  readonly exito = signal(false);
  readonly errorGeneral = signal<Mensaje | null>(null);
  get idiomaBoton(): string {
    return this.languageService.isEnglish() ? 'ES' : 'EN';
  }

  get textoBoton(): string {
    return this.enviando() ? this.MESSAGES.LOADING : this.MESSAGES.SUBMIT;
  }

  get MESSAGES() {
    return this.languageService.getMessages(RECUPERAR_MESSAGES, RECUPERAR_MESSAGES_EN);
  }
  get BRAND() {
    return this.languageService.getMessages(LOGIN_MESSAGES, LOGIN_MESSAGES_EN);
  }

  readonly formulario = this.fb.group({
    correoElectronico: ['', [requeridoSinEspacios, correoValido, correoUcb]],
  });

  mensajeError(campo: Campo): string | null {
    const control = this.formulario.controls[campo];
    if (!control.touched) return null;
    if (control.hasError('required')) return this.MESSAGES.REQUIRED_EMAIL;
    return control.invalid ? this.MESSAGES.INVALID_EMAIL : null;
  }

  get descripcionCorreo(): string | null {
    return this.mensajeError('correoElectronico') ? 'recuperar-correo-error' : null;
  }

  enviar(): void {
    if (this.enviando() || this.exito()) return;
    this.errorGeneral.set(null);
    const correo = this.formulario.controls.correoElectronico;
    correo.setValue(correo.value.trim().toLowerCase());
    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.authService.solicitarRecuperacion(this.formulario.getRawValue())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.enviando.set(false);
          this.exito.set(true);
          this.formulario.reset();
        },
        error: (error: ErrorAuth) => {
          this.enviando.set(false);
          this.errorGeneral.set(this.obtenerMensajeError(error));
        },
      });
  }

  private obtenerMensajeError(error: ErrorAuth): Mensaje {
    return mapearErrorRecuperacion(error);
  }
}
