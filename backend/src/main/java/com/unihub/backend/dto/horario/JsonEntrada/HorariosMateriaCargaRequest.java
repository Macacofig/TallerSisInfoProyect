package com.unihub.backend.dto.horario;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;

import java.util.List;

public record HorariosMateriaCargaRequest(
        Long idMateria,

        @NotBlank(message = "La sigla es obligatoria")
        String sigla,

        @Min(value = 1, message = "El paralelo debe ser mayor que cero")
        Integer paralelo,

        @NotBlank(message = "El nombre de la materia es obligatorio")
        String nombreMateria,

        @NotEmpty(message = "La materia debe tener al menos un bloque horario")
        @Valid
        List<HorarioMateriaBloqueCargaRequest> horarios
) {
    public HorariosMateriaCargaRequest {
        sigla = sigla == null ? null : sigla.trim();
        nombreMateria = nombreMateria == null ? null : nombreMateria.trim();
        paralelo = paralelo == null || paralelo < 1 ? 1 : paralelo;
        horarios = horarios == null ? List.of() : List.copyOf(horarios);
    }
}
