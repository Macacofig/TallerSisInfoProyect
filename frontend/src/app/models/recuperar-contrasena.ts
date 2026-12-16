export interface SolicitarRecuperacionRequest {
  correoElectronico: string;
}
export interface ConfirmarRecuperacionRequest {
  token: string;
  nuevaContrasena: string;
  confirmarNuevaContrasena: string;
}
export interface RecuperacionResponse {
  mensaje: string;
}
