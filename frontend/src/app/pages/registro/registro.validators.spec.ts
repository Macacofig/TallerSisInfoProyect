import { FormControl, Validators } from '@angular/forms';
import { contrasenaValida, correoUcb, correoValido, requeridoSinEspacios } from './registro.validators';

describe('Shared recovery and registration validators', () => {
  it.each([
    ['', false], ['   ', false], ['ana@gmail.com', false],
    ['ana@@ucb.edu.bo', false], ['ana@ucb.edu.bo.evil.test', false],
    ['ana@ucb.edu.bo', true], [' ANA@UCB.EDU.BO ', true],
  ])('checks institutional email %s', (value, valid) => {
    const control = new FormControl(value, [requeridoSinEspacios, correoValido, correoUcb]);
    expect(control.valid).toBe(valid);
  });

  it.each([
    ['', 'required'], ['Aa1!', 'passwordMinLength'],
    ['nuevaclave1!', 'passwordUppercase'], ['NuevaClave!', 'passwordNumber'],
    ['NuevaClave1', 'passwordSpecial'], ['NuevaClave1 ', 'passwordSpecial'],
    ['NuevaClave1\t', 'passwordSpecial'],
  ])('rejects password that violates %s', (value, error) => {
    const control = new FormControl(value, [Validators.required, contrasenaValida]);
    expect(control.hasError(error)).toBe(true);
  });

  it('accepts a password matching the recovery API policy', () => {
    expect(new FormControl('NuevaClave1!', [Validators.required, contrasenaValida]).valid).toBe(true);
  });
});
