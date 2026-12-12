
package com.unihub.backend.service;

import com.unihub.backend.common.CorreoConstants;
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
        mensaje.setSubject(CorreoConstants.RECUPERACION_ASUNTO);

        mensaje.setText(String.format(CorreoConstants.RECUPERACION_TEXTO_FORMATO, enlace));

        mailSender.send(mensaje);
    }
}
