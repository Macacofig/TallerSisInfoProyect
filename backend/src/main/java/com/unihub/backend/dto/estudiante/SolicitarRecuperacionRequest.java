
package com.unihub.backend.dto.estudiante;

import com.unihub.backend.common.CorreoConstants;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

public record SolicitarRecuperacionRequest(

        @NotBlank(message = CorreoConstants.CORREO_OBLIGATORIO)
        @Email(message = CorreoConstants.CORREO_INVALIDO)
        String correoElectronico

) {
    public SolicitarRecuperacionRequest {
        correoElectronico = correoElectronico == null
                ? null
                : correoElectronico.trim();
    }
}
