package com.unihub.backend.dto.horario;

import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Selección interna que Gemini debe devolver.
 * No contiene horarios: estos se recuperan de las ofertas originales.
 */
public record HorarioGeneracionIASeleccionResponse(
        @JsonProperty("idMateria") Long idMateria,
        @JsonProperty("idDocente") Long idDocente,
        @JsonProperty("paralelo") Integer paralelo
) {
}
