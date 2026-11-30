package com.unihub.backend.dto.horario;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;

public record HorariosMateriaResponse(
        @JsonProperty("id") Long id,
        @JsonProperty("idMateria") Long idMateria,
        @JsonProperty("sigla") String sigla,
        @JsonProperty("paralelo") Integer paralelo,
        @JsonProperty("nombreMateria") String nombreMateria,
        @JsonProperty("horarios") List<HorarioMateriaBloqueCargaResponse> horarios
) {
}
