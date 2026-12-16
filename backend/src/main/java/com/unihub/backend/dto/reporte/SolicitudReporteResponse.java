package com.unihub.backend.dto.reporte;

public record SolicitudReporteResponse(
        Long id,
        String titulo,
        Long idMaterial,
        Long idEstudiante,
        String nombreEstudiante,
        String estado
) {
}
