import { ErrorAuth } from '../models/registrar';
import { RECUPERAR_MESSAGES } from '../strings/recuperar-contrasena/recuperar-contrasena.messages';

type MensajeErrorRecuperacion = Extract<
  keyof typeof RECUPERAR_MESSAGES,
  'VALIDATION' | 'CONNECTION' | 'TIMEOUT' | 'SERVER'
>;

export function mapearErrorRecuperacion(error: ErrorAuth): MensajeErrorRecuperacion {
  if (error.estado === 400) return 'VALIDATION';
  switch (error.codigo) {
    case 'SIN_CONEXION': return 'CONNECTION';
    case 'TIEMPO_AGOTADO': return 'TIMEOUT';
    default: return 'SERVER';
  }
}
