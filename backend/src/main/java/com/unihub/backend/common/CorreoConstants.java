package com.unihub.backend.common;

public final class CorreoConstants {

    private CorreoConstants() {
    }

    // DTO - ConfirmarRecuperacionRequest
    public static final String TOKEN_OBLIGATORIO = "El token es obligatorio";
    public static final String NUEVA_CONTRASENA_OBLIGATORIA = "La nueva contraseña es obligatoria";
    public static final String NUEVA_CONTRASENA_TAMANO_MINIMO = "La contraseña debe tener al menos 8 caracteres";
    public static final String NUEVA_CONTRASENA_REGEX = "^(?=.*[A-Z])(?=.*\\d)(?=.*[^A-Za-z\\d\\s]).+$";
    public static final String NUEVA_CONTRASENA_FORMATO = "La contraseña debe incluir una mayúscula, un número y un carácter especial";
    public static final String CONFIRMACION_CONTRASENA_OBLIGATORIA = "La confirmación de la contraseña es obligatoria";

    // DTO - SolicitarRecuperacionRequest
    public static final String CORREO_OBLIGATORIO = "El correo electrónico es obligatorio";
    public static final String CORREO_INVALIDO = "El correo electrónico no es válido";

    // EmailService
    public static final String RECUPERACION_ASUNTO = "Recuperación de contraseña - UniHub";
    public static final String RECUPERACION_TEXTO_FORMATO =
            "Hola,\n\n" +
            "Hemos recibido una solicitud para recuperar tu contraseña de UniHub.\n\n" +
            "Para establecer una nueva contraseña, ingresa al siguiente enlace:\n\n" +
            "%s\n\n" +
            "Este enlace tiene una validez máxima de 5 minutos y solo puede utilizarse una vez.\n\n" +
            "Si no solicitaste este cambio, puedes ignorar este correo.\n\n" +
            "Saludos,\n" +
            "Equipo UniHub";

    // EstudianteService
    public static final String SOLICITUD_RECUPERACION_PROCESADA = "Solicitud de recuperación procesada";
    public static final String CONTRASENAS_NO_COINCIDEN = "Las contraseñas no coinciden";
    public static final String ENLACE_RECUPERACION_INVALIDO_O_EXPIRADO = "El enlace de recuperación es inválido o ha expirado";
    public static final String ENLACE_RECUPERACION_INVALIDADO = "El enlace de recuperación ya fue utilizado o ha sido invalidado";
    public static final String CONTRASENA_RECUPERADA_CORRECTAMENTE = "Contraseña recuperada correctamente";

    // PasswordRecoveryTokenService
    public static final String SECRET_RECUPERACION_INVALIDO = "PASSWORD_RECOVERY_JWT_SECRET debe tener al menos 32 bytes";
    public static final String DURACION_TOKEN_RECUPERACION_INVALIDA = "La duración del token de recuperación debe ser de máximo 300 segundos";
}
