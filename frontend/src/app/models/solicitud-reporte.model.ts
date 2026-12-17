export type EstadoSolicitudReporte = 'PENDIENTE' | 'ACEPTADA' | 'RECHAZADA';

export interface SolicitudReporteRequest {
  idMaterial: number;
  idEstudiante: number;
}

export interface SolicitudReporteResponse {
  id: number;
  titulo: string;
  idMaterial: number | null;
  idEstudiante: number | null;
  nombreEstudiante: string | null;
  estado: EstadoSolicitudReporte;
}
