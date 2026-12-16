
package com.unihub.backend.service;

import com.google.genai.Client;
import com.google.genai.types.GenerateContentResponse;
import com.unihub.backend.common.GeminiConstants;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.stream.Collectors;

@Service
public class GeminiService {

    private final Client client;

    @Value("${gemini.model}")
    private String model;

    public GeminiService(Client client) {
        this.client = client;
    }

    public String actualizarResumen(
            String nombreMateria,
            String resumenAnterior,
            List<String> nuevosTextos
    ) {

        String textosConsolidados = nuevosTextos.stream()
                .map(texto -> "- " + texto.trim())
                .collect(Collectors.joining("\n"));

        String resumenExistente =
                resumenAnterior == null || resumenAnterior.isBlank()
                        ? GeminiConstants.RESUMEN_NO_EXISTENTE
                        : resumenAnterior;

        String prompt = GeminiConstants.PROMPT_ACTUALIZAR_RESUMEN.formatted(
                nombreMateria,
                resumenExistente,
                textosConsolidados
        );

        GenerateContentResponse response =
                client.models.generateContent(
                        model,
                        prompt,
                        null
                );

        String resultado = response.text();

        if (resultado == null || resultado.isBlank()) {
            throw new IllegalStateException(
                    String.format(GeminiConstants.RESPUESTA_VACIA_FORMATO, nombreMateria)
            );
        }

        return resultado.trim();
    }
}
