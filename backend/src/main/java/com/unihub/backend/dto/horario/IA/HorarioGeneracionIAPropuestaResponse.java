package com.unihub.backend.dto.horario;

import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

/**
 * Estructura interna esperada desde Gemini.
 */
public record HorarioGeneracionIAPropuestaResponse(
        @JsonProperty("propuestas")
        List<HorarioGeneracionIAPropuesta> propuestas
) {
    public record HorarioGeneracionIAPropuesta(
            @JsonProperty("selecciones")
            List<HorarioGeneracionIASeleccionResponse> selecciones
    ) {
    }
}
