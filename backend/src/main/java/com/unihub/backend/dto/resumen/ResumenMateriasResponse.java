package com.unihub.backend.dto.resumen;

public record ResumenMateriasResponse(
    Long materiaId,
    String resumen,
    boolean estadoNuevaActualizacionCalificacion
) {
}
