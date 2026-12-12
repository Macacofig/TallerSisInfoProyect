
package com.unihub.backend.dto.estudiante;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record SolicitarRecuperacionRequest(

        @NotBlank(message = "El correo electrónico es obligatorio")
        @Email(message = "El correo electrónico no es válido")
        String correoElectronico

) {
    public SolicitarRecuperacionRequest {
        correoElectronico = correoElectronico == null
                ? null
                : correoElectronico.trim();
    }
}
