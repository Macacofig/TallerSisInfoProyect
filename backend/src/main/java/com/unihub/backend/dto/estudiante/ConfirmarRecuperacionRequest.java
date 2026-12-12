
package com.unihub.backend.dto.estudiante;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ConfirmarRecuperacionRequest(

        @NotBlank(message = "El token es obligatorio")
        String token,

        @NotBlank(message = "La nueva contraseña es obligatoria")
        @Size(min = 8, message = "La contraseña debe tener al menos 8 caracteres")
        @Pattern(
                regexp = "^(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z\\d\\s]).+$",
                message = "La contraseña debe incluir una mayúscula, un número y un carácter especial"
        )
        String nuevaContrasena,

        @NotBlank(message = "La confirmación de la contraseña es obligatoria")
        String confirmarNuevaContrasena

) {}
