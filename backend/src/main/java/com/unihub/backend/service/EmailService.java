
package com.unihub.backend.service;

import com.unihub.backend.common.CorreoConstants;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Map;

@Service
public class EmailService {

    private final RestClient restClient;
    private final String frontendUrl;
    private final String clientId;
    private final String clientSecret;
    private final String refreshToken;

    public EmailService(
            RestClient.Builder restClientBuilder,
            @Value("${app.password-recovery.frontend-url}") String frontendUrl,
            @Value("${app.google.client-id}") String clientId,
            @Value("${app.google.client-secret}") String clientSecret,
            @Value("${app.google.refresh-token}") String refreshToken
    ) {
        this.restClient = restClientBuilder.build();
        this.frontendUrl = frontendUrl;
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.refreshToken = refreshToken;
    }

    private String obtenerAccessToken() {

        MultiValueMap<String, String> form =
                new LinkedMultiValueMap<>();

        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);
        form.add("refresh_token", refreshToken);
        form.add("grant_type", "refresh_token");

        Map<?, ?> response = restClient.post()
                .uri("https://oauth2.googleapis.com/token")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form)
                .retrieve()
                .body(Map.class);

        if (response == null || response.get("access_token") == null) {
            throw new IllegalStateException(
                    "Google no devolvió un access_token."
            );
        }

        return response.get("access_token").toString();
    }

    public void enviarCorreoRecuperacion(
            String destinatario,
            String token
    ) {

        String enlace = UriComponentsBuilder
                .fromUriString(frontendUrl)
                .queryParam("token", token)
                .build()
                .encode()
                .toUriString();

        String texto = String.format(
                CorreoConstants.RECUPERACION_TEXTO_FORMATO,
                enlace
        );

        String asunto = Base64.getEncoder().encodeToString(
                CorreoConstants.RECUPERACION_ASUNTO
                        .getBytes(StandardCharsets.UTF_8)
        );

        String mensaje = String.join("\r\n",
                "To: " + destinatario,
                "Subject: =?UTF-8?B?" + asunto + "?=",
                "MIME-Version: 1.0",
                "Content-Type: text/plain; charset=UTF-8",
                "Content-Transfer-Encoding: 8bit",
                "",
                texto
        );

        String mensajeCodificado = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(
                        mensaje.getBytes(StandardCharsets.UTF_8)
                );

        String accessToken = obtenerAccessToken();

        Map<String, String> body = Map.of(
                "raw", mensajeCodificado
        );

        restClient.post()
                .uri("https://gmail.googleapis.com/gmail/v1/users/me/messages/send")
                .headers(headers ->
                        headers.setBearerAuth(accessToken)
                )
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .toBodilessEntity();
    }
}
