
package com.unihub.backend.dto.estudiante;

import com.unihub.backend.common.CorreoConstants;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ConfirmarRecuperacionRequest(

        @NotBlank(message = CorreoConstants.TOKEN_OBLIGATORIO)
        String token,

        @NotBlank(message = CorreoConstants.NUEVA_CONTRASENA_OBLIGATORIA)
        @Size(min = 8, message = CorreoConstants.NUEVA_CONTRASENA_TAMANO_MINIMO)
        @Pattern(
                regexp = CorreoConstants.NUEVA_CONTRASENA_REGEX,
                message = CorreoConstants.NUEVA_CONTRASENA_FORMATO
        )
        String nuevaContrasena,

        @NotBlank(message = CorreoConstants.CONFIRMACION_CONTRASENA_OBLIGATORIA)
        String confirmarNuevaContrasena

) {}
