package com.unihub.backend.mapper;

import com.unihub.backend.dto.reporte.SolicitudReporteResponse;
import com.unihub.backend.entity.SolicitudReporte;
import org.springframework.stereotype.Component;

@Component
public class SolicitudReporteMapper {

    public SolicitudReporteResponse toResponse(SolicitudReporte solicitud) {
        return new SolicitudReporteResponse(
                solicitud.getId(),
                solicitud.getTitulo(),
                solicitud.getMaterial() == null ? null : solicitud.getMaterial().getId(),
                solicitud.getEstudiante() == null ? null : solicitud.getEstudiante().getId(),
                solicitud.getEstudiante() == null ? null : solicitud.getEstudiante().getNombre(),
                solicitud.getEstado().name()
        );
    }
}
