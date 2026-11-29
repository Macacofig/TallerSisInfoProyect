package com.unihub.backend.dto.horario;

import com.fasterxml.jackson.annotation.JsonProperty;

public record HorarioMateriaBloqueCargaResponse(
        @JsonProperty("nombreDocente") String nombreDocente,
        @JsonProperty("dia") int dia,
        @JsonProperty("horas") String horas
) {
}
