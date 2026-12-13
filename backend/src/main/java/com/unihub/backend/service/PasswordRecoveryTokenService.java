
package com.unihub.backend.service;

import com.unihub.backend.common.CorreoConstants;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;

@Service
public class PasswordRecoveryTokenService {

    private static final String PURPOSE = "PASSWORD_RESET"; 

    private final SecretKey signingKey;
    private final long expirationSeconds;

    public PasswordRecoveryTokenService(
            @Value("${app.password-recovery.secret}") String secret,
            @Value("${app.password-recovery.expiration-seconds:300}") long expirationSeconds
    ) {
        byte[] keyBytes = secret.getBytes(StandardCharsets.UTF_8);

        if (keyBytes.length < 32) {
            throw new IllegalArgumentException(
                    CorreoConstants.SECRET_RECUPERACION_INVALIDO
            );
        }

        if (expirationSeconds <= 0 || expirationSeconds > 300) {
            throw new IllegalArgumentException(
                    CorreoConstants.DURACION_TOKEN_RECUPERACION_INVALIDA
            );
        }

        this.signingKey = Keys.hmacShaKeyFor(keyBytes);
        this.expirationSeconds = expirationSeconds;
    }

    public String generarToken(Long studentId, Long recoveryVersion) {

        Instant ahora = Instant.now();

        return Jwts.builder()
                .subject(String.valueOf(studentId))
                .claim("studentId", studentId)
                .claim("purpose", PURPOSE)
                .claim("recoveryVersion", recoveryVersion)
                .issuedAt(Date.from(ahora))
                .expiration(Date.from(ahora.plusSeconds(expirationSeconds)))
                .signWith(signingKey)
                .compact();
    }

    public Optional<RecoveryTokenData> validarToken(String token) {

        try {

            Claims claims = Jwts.parser()
                    .verifyWith(signingKey)
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            String purpose = claims.get("purpose", String.class);

            if (!PURPOSE.equals(purpose)) {
                return Optional.empty();
            }

            Long studentId = claims.get("studentId", Long.class);

            Number versionClaim = claims.get("recoveryVersion", Number.class);

            if (studentId == null || versionClaim == null) {
                return Optional.empty();
            }

            return Optional.of(
                    new RecoveryTokenData(
                            studentId,
                            versionClaim.longValue()
                    )
            );

        } catch (JwtException | IllegalArgumentException exception) {
            return Optional.empty();
        }
    }

    public record RecoveryTokenData(
            Long studentId,
            Long recoveryVersion
    ) {}
}
