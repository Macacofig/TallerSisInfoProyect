package com.unihub.backend.repository;

import com.unihub.backend.entity.SolicitudReporte;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SolicitudReporteRepository extends JpaRepository<SolicitudReporte, Long> {

    List<SolicitudReporte> findByEstadoOrderByIdAsc(SolicitudReporte.EstadoSolicitudReporte estado);

    boolean existsByMaterialIdAndEstudianteIdAndEstado(
            Long idMaterial,
            Long idEstudiante,
            SolicitudReporte.EstadoSolicitudReporte estado
    );

    Optional<SolicitudReporte> findByIdAndEstado(Long id, SolicitudReporte.EstadoSolicitudReporte estado);
}
