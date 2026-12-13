
package com.unihub.backend.controller;

import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;

import java.security.SecureRandom;
import java.util.Base64;
import java.util.Map;

@RestController
@RequestMapping("/api/email/oauth2")
public class GoogleOAuthController {

    private static final String SCOPE =
            "https://www.googleapis.com/auth/gmail.send";

    private final RestClient restClient;
    private final String clientId;
    private final String clientSecret;
    private final String redirectUri;

    public GoogleOAuthController(
            RestClient.Builder builder,
            @Value("${app.google.client-id}") String clientId,
            @Value("${app.google.client-secret}") String clientSecret,
            @Value("${app.google.redirect-uri}") String redirectUri
    ) {
        this.restClient = builder.build();
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.redirectUri = redirectUri;
    }

    @GetMapping("/authorize")
    public ResponseEntity<Void> authorize(HttpSession session) {

        byte[] bytes = new byte[32];
        new SecureRandom().nextBytes(bytes);

        String state = Base64.getUrlEncoder()
                .withoutPadding()
                .encodeToString(bytes);

        session.setAttribute("google_oauth_state", state);

        String authorizationUrl = UriComponentsBuilder
                .fromUriString(
                        "https://accounts.google.com/o/oauth2/v2/auth"
                )
                .queryParam("client_id", clientId)
                .queryParam("redirect_uri", redirectUri)
                .queryParam("response_type", "code")
                .queryParam("scope", SCOPE)
                .queryParam("access_type", "offline")
                .queryParam("prompt", "consent")
                .queryParam("state", state)
                .build()
                .encode()
                .toUriString();

        return ResponseEntity.status(HttpStatus.FOUND)
                .header("Location", authorizationUrl)
                .build();
    }

    @GetMapping("/callback")
    public ResponseEntity<String> callback(
            @RequestParam(required = false) String code,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String error,
            HttpSession session
    ) {

        if (error != null) {
            return ResponseEntity.badRequest()
                    .body("Google no autorizó el acceso: " + error);
        }

        String expectedState =
                (String) session.getAttribute("google_oauth_state");

        session.removeAttribute("google_oauth_state");

        if (expectedState == null || !expectedState.equals(state)) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("Estado OAuth inválido. Vuelve a iniciar la autorización.");
        }

        if (code == null || code.isBlank()) {
            return ResponseEntity.badRequest()
                    .body("No se recibió el código de autorización.");
        }

        MultiValueMap<String, String> form =
                new LinkedMultiValueMap<>();

        form.add("code", code);
        form.add("client_id", clientId);
        form.add("client_secret", clientSecret);
        form.add("redirect_uri", redirectUri);
        form.add("grant_type", "authorization_code");

        Map<?, ?> response = restClient.post()
                .uri("https://oauth2.googleapis.com/token")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form)
                .retrieve()
                .body(Map.class);

        if (response == null || response.get("refresh_token") == null) {
            return ResponseEntity.internalServerError()
                    .body("Google no devolvió un refresh_token. "
                            + "Revisa la autorización y vuelve a intentarlo.");
        }

        String refreshToken =
                response.get("refresh_token").toString();

        return ResponseEntity.ok()
                .contentType(MediaType.TEXT_PLAIN)
                .body("Autorización completada.\n\n"
                        + "Guarda este refresh_token como variable "
                        + "de entorno GOOGLE_OAUTH_REFRESH_TOKEN:\n\n"
                        + refreshToken
                        + "\n\nNo compartas este valor con nadie.");
    }
}
