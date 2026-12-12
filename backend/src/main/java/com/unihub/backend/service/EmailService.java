
package com.unihub.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.web.util.UriComponentsBuilder;

@Service
public class EmailService {

    private final JavaMailSender mailSender;
    private final String frontendUrl;
    private final String from;

    public EmailService(
            JavaMailSender mailSender,
            @Value("${app.password-recovery.frontend-url}") String frontendUrl,
            @Value("${spring.mail.username}") String from
    ) {
        this.mailSender = mailSender;
        this.frontendUrl = frontendUrl;
        this.from = from;
    }

    public void enviarCorreoRecuperacion(String destinatario, String token) {

        String enlace = UriComponentsBuilder
                .fromUriString(frontendUrl)
                .queryParam("token", token)
                .build()
                .encode()
                .toUriString();

        SimpleMailMessage mensaje = new SimpleMailMessage();

        mensaje.setFrom(from);
        mensaje.setTo(destinatario);
        mensaje.setSubject("Recuperación de contraseña - UniHub");

        mensaje.setText(
                "Hola,\n\n" +
                "Hemos recibido una solicitud para recuperar tu contraseña de UniHub.\n\n" +
                "Para establecer una nueva contraseña, ingresa al siguiente enlace:\n\n" +
                enlace + "\n\n" +
                "Este enlace tiene una validez máxima de 5 minutos y solo puede utilizarse una vez.\n\n" +
                "Si no solicitaste este cambio, puedes ignorar este correo.\n\n" +
                "Saludos,\n" +
                "Equipo UniHub"
        );

        mailSender.send(mensaje);
    }
}
