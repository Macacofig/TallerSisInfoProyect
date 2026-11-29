package com.unihub.backend.dto.horario;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

public record HorarioMateriaBloqueCargaRequest(
        @NotBlank(message = "El nombre del docente es obligatorio")
        String nombreDocente,

        @Min(value = 1, message = "El día debe estar entre 1 y 7")
        @Max(value = 7, message = "El día debe estar entre 1 y 7")
        int dia,

        @NotBlank(message = "El rango de horas es obligatorio")
        String horas
) {
    public HorarioMateriaBloqueCargaRequest {
        nombreDocente = nombreDocente == null ? null : nombreDocente.trim();
        horas = horas == null ? null : horas.trim();
    }
}
