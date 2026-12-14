import { ErrorAuth } from '../models/registrar';
import { mapearErrorRecuperacion } from './recuperacion-error.utils';

describe('Recovery error messages', () => {
  it.each([
    [{ estado: 400, codigo: 'VALIDACION' }, 'VALIDATION'],
    [{ estado: 400, codigo: 'SIN_CONEXION' }, 'VALIDATION'],
    [{ estado: 0, codigo: 'SIN_CONEXION' }, 'CONNECTION'],
    [{ estado: 0, codigo: 'TIEMPO_AGOTADO' }, 'TIMEOUT'],
    [{ estado: 500, codigo: 'SERVIDOR' }, 'SERVER'],
    [{ estado: 409, codigo: 'CORREO_DUPLICADO' }, 'SERVER'],
  ] satisfies [ErrorAuth, string][])('maps %j to %s', (error, expected) => {
    expect(mapearErrorRecuperacion(error)).toBe(expected);
  });
});
