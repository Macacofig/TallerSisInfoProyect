
package com.unihub.backend.config;

import com.google.genai.Client;
import com.unihub.backend.common.GeminiConstants;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class GeminiConfig {

    @Bean(destroyMethod = "close")
    public Client geminiClient(
            @Value("${gemini.api-key}") String apiKey
    ) {
        if (apiKey == null || apiKey.isBlank()) {
            throw new IllegalStateException(
                    GeminiConstants.API_KEY_NO_CONFIGURADA
            );
        }

        return Client.builder()
                .apiKey(apiKey)
                .build();
    }
}
