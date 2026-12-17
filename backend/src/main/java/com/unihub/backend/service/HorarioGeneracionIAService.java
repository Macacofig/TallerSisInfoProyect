package com.unihub.backend.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.google.genai.Client;
import com.google.genai.types.GenerateContentResponse;
import com.unihub.backend.common.DiaSemana;
import com.unihub.backend.common.HorarioGeneracionIAConstants;
import com.unihub.backend.dto.horario.HorarioBloqueGeneradoResponse;
import com.unihub.backend.dto.horario.HorarioBloqueResultadoResponse;
import com.unihub.backend.dto.horario.HorarioFiltroRequest;
import com.unihub.backend.dto.horario.HorarioGeneracionIAPropuestaResponse;
import com.unihub.backend.dto.horario.HorarioGeneracionIAPropuestaResponse.HorarioGeneracionIAPropuesta;
import com.unihub.backend.dto.horario.HorarioGeneracionIARequest;
import com.unihub.backend.dto.horario.HorarioGeneracionIASeleccionResponse;
import com.unihub.backend.dto.horario.HorarioOfertaResponse;
import com.unihub.backend.dto.horario.HorarioResponse1;
import com.unihub.backend.dto.horario.HorarioResponse2;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class HorarioGeneracionIAService {

    private final Client geminiClient;
    private final ObjectMapper objectMapper;

    @Value("${gemini.model}")
    private String model;

    public HorarioGeneracionIAService(Client geminiClient, ObjectMapper objectMapper) {
        this.geminiClient = geminiClient;
        this.objectMapper = objectMapper;
    }

    public List<HorarioResponse2> generar(HorarioGeneracionIARequest request) {
        if (request == null) {
            throw new IllegalArgumentException(HorarioGeneracionIAConstants.SOLICITUD_INVALIDA);
        }
        if (request.materias() == null || request.materias().isEmpty()) {
            throw new IllegalArgumentException(HorarioGeneracionIAConstants.MATERIAS_VACIAS);
        }

        HorarioFiltroRequest filtros = request.filtros() == null
                ? new HorarioFiltroRequest(null, null, null, null, false)
                : request.filtros();

        String prompt = construirPrompt(request.materias(), filtros);
        GenerateContentResponse geminiResponse =
                geminiClient.models.generateContent(model, prompt, null);

        String json = geminiResponse.text();
        if (json == null || json.isBlank()) {
            throw new IllegalStateException(HorarioGeneracionIAConstants.RESPUESTA_GEMINI_VACIA);
        }

        HorarioGeneracionIAPropuestaResponse propuestas = parsearRespuesta(json);
        return validarYConvertir(propuestas, request.materias(), filtros);
    }

    private String construirPrompt(List<HorarioResponse1> materias, HorarioFiltroRequest filtros) {
        try {
            String filtrosJson = objectMapper.writeValueAsString(filtros);
            String materiasJson = objectMapper.writeValueAsString(materias);
            return HorarioGeneracionIAConstants.PROMPT_GENERAR_HORARIOS.formatted(
                    HorarioGeneracionIAConstants.MAX_PROPUESTAS,
                    filtrosJson,
                    materiasJson
            );
        } catch (JsonProcessingException e) {
            throw new IllegalArgumentException(
                    "No fue posible preparar los datos para la generación de horarios.", e);
        }
    }

    private HorarioGeneracionIAPropuestaResponse parsearRespuesta(String respuesta) {
        String json = respuesta.trim();
        if (json.startsWith("```")) {
            json = json.replaceFirst("^```(?:json)?\\s*", "");
            json = json.replaceFirst("\\s*```$", "");
        }
        try {
            return objectMapper.readValue(json, HorarioGeneracionIAPropuestaResponse.class);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(
                    HorarioGeneracionIAConstants.RESPUESTA_GEMINI_INVALIDA, e);
        }
    }

    private List<HorarioResponse2> validarYConvertir(
            HorarioGeneracionIAPropuestaResponse respuesta,
            List<HorarioResponse1> materias,
            HorarioFiltroRequest filtros
    ) {
        if (respuesta == null || respuesta.propuestas() == null) {
            return List.of();
        }

        Map<Long, HorarioResponse1> materiasPorId = new HashMap<>();
        for (HorarioResponse1 materia : materias) {
            if (materia == null || materia.idMateria() == null
                    || materiasPorId.put(materia.idMateria(), materia) != null) {
                throw new IllegalArgumentException(
                        "La lista de materias contiene registros nulos o IDs duplicados.");
            }
        }

        List<HorarioResponse2> resultados = new ArrayList<>();
        Set<String> propuestasVistas = new HashSet<>();

        for (HorarioGeneracionIAPropuesta propuesta : respuesta.propuestas()) {
            if (propuesta == null || propuesta.selecciones() == null
                    || propuesta.selecciones().isEmpty()) {
                continue;
            }
            if (resultados.size() >= HorarioGeneracionIAConstants.MAX_PROPUESTAS) {
                break;
            }

            List<OfertaSeleccionada> seleccionadas =
                    resolverSelecciones(propuesta.selecciones(), materiasPorId, filtros);

            if (seleccionadas == null || !cumpleCantidadYObligatorias(seleccionadas, filtros)) {
                continue;
            }
            if (hayConflictos(seleccionadas)) {
                continue;
            }

            String clave = seleccionadas.stream()
                    .map(s -> s.materia().idMateria() + ":" + s.oferta().idDocente()
                            + ":" + s.oferta().paralelo())
                    .sorted()
                    .collect(Collectors.joining("|"));
            if (!propuestasVistas.add(clave)) {
                continue;
            }

            resultados.add(convertirRespuesta(seleccionadas, filtros));
        }

        resultados.sort(Comparator
                .comparingInt(HorarioResponse2::puntuacion).reversed()
                .thenComparing(Comparator.comparingInt(HorarioResponse2::cantidadMaterias).reversed()));
        return resultados;
    }

    private List<OfertaSeleccionada> resolverSelecciones(
            List<HorarioGeneracionIASeleccionResponse> selecciones,
            Map<Long, HorarioResponse1> materiasPorId,
            HorarioFiltroRequest filtros
    ) {
        List<OfertaSeleccionada> resultado = new ArrayList<>();
        Set<Long> materiasElegidas = new HashSet<>();

        for (HorarioGeneracionIASeleccionResponse seleccion : selecciones) {
            if (seleccion == null || seleccion.idMateria() == null
                    || seleccion.idDocente() == null || seleccion.paralelo() == null) {
                return null;
            }

            HorarioResponse1 materia = materiasPorId.get(seleccion.idMateria());
            if (materia == null || !materiasElegidas.add(seleccion.idMateria())
                    || filtros.materiasExcluidas().contains(seleccion.idMateria())) {
                return null;
            }

            HorarioOfertaResponse oferta = materia.ofertas() == null ? null
                    : materia.ofertas().stream()
                    .filter(o -> o != null
                            && seleccion.idDocente().equals(o.idDocente())
                            && seleccion.paralelo() == o.paralelo())
                    .findFirst().orElse(null);

            if (oferta == null || oferta.horarios() == null || oferta.horarios().isEmpty()
                    || !cumpleRestriccionDocente(seleccion.idMateria(), seleccion.idDocente(), filtros)) {
                return null;
            }

            resultado.add(new OfertaSeleccionada(materia, oferta));
        }
        return resultado;
    }

    private boolean cumpleRestriccionDocente(Long materiaId, Long docenteId, HorarioFiltroRequest filtros) {
        for (Map.Entry<Long, List<Long>> entry : filtros.docentes().entrySet()) {
            if (entry.getValue() != null && entry.getValue().contains(materiaId)
                    && !entry.getKey().equals(docenteId)) {
                return false;
            }
        }
        return true;
    }

    private boolean cumpleCantidadYObligatorias(
            List<OfertaSeleccionada> seleccionadas,
            HorarioFiltroRequest filtros
    ) {
        int cantidad = seleccionadas.size();
        int min = filtros.cantidadMaterias().min() == null ? 1 : filtros.cantidadMaterias().min();
        int max = filtros.cantidadMaterias().max() == null ? 6 : filtros.cantidadMaterias().max();

        if (cantidad < min || cantidad > max) {
            return false;
        }

        Set<Long> ids = seleccionadas.stream()
                .map(s -> s.materia().idMateria())
                .collect(Collectors.toSet());
        return ids.containsAll(filtros.materiasObligatorias());
    }

    private boolean hayConflictos(List<OfertaSeleccionada> seleccionadas) {
        List<Bloque> bloques = new ArrayList<>();

        for (OfertaSeleccionada seleccion : seleccionadas) {
            List<Bloque> bloquesOferta = new ArrayList<>();
            for (var horario : seleccion.oferta().horarios()) {
                String[] rango = horario.horas() == null
                        ? new String[0] : horario.horas().trim().split("\\s*-\\s*");
                Integer dia = DiaSemana.numero(horario.dia());
                if (rango.length != 2 || dia == null) {
                    return true;
                }
                try {
                    LocalTime inicio = LocalTime.parse(rango[0]);
                    LocalTime fin = LocalTime.parse(rango[1]);
                    if (!inicio.isBefore(fin)) {
                        return true;
                    }
                    Bloque nuevo = new Bloque(dia, inicio, fin);
                    if (bloquesOferta.stream().anyMatch(anterior -> seSolapan(anterior, nuevo))) {
                        return true;
                    }
                    if (bloques.stream().anyMatch(anterior -> seSolapan(anterior, nuevo))) {
                        return true;
                    }
                    bloquesOferta.add(nuevo);
                } catch (RuntimeException e) {
                    return true;
                }
            }
            bloques.addAll(bloquesOferta);
        }
        return false;
    }

    private boolean seSolapan(Bloque a, Bloque b) {
        return a.dia() == b.dia()
                && a.inicio().isBefore(b.fin())
                && a.fin().isAfter(b.inicio());
    }

    private HorarioResponse2 convertirRespuesta(
            List<OfertaSeleccionada> seleccionadas,
            HorarioFiltroRequest filtros
    ) {
        List<HorarioBloqueResultadoResponse> horariosRespuesta = seleccionadas.stream()
                .map(seleccion -> new HorarioBloqueResultadoResponse(
                        seleccion.materia().nombreMateria(),
                        seleccion.oferta().docente(),
                        seleccion.oferta().horarios().stream()
                                .map(bloque -> {
                                    String[] rango = bloque.horas().trim().split("\\s*-\\s*");
                                    return new HorarioBloqueGeneradoResponse(
                                            bloque.dia(),
                                            LocalTime.parse(rango[0]).toString(),
                                            LocalTime.parse(rango[1]).toString()
                                    );
                                })
                                .toList()
                ))
                .toList();

        int puntuacion = seleccionadas.size();
        for (OfertaSeleccionada seleccion : seleccionadas) {
            Long materiaId = seleccion.materia().idMateria();
            if (filtros.materiasObligatorias().contains(materiaId)) {
                puntuacion += 10;
            }
            if (filtros.docentes().getOrDefault(seleccion.oferta().idDocente(), List.of())
                    .contains(materiaId)) {
                puntuacion += 10;
            }
        }

        if (Boolean.TRUE.equals(filtros.evitarHuecos()) && !tieneHuecos(seleccionadas)) {
            puntuacion += 5;
        }

        return new HorarioResponse2(seleccionadas.size(), puntuacion, horariosRespuesta);
    }

    private boolean tieneHuecos(List<OfertaSeleccionada> seleccionadas) {
        Map<Integer, List<Bloque>> porDia = new HashMap<>();
        for (OfertaSeleccionada seleccion : seleccionadas) {
            for (var horario : seleccion.oferta().horarios()) {
                String[] rango = horario.horas().trim().split("\\s*-\\s*");
                int dia = DiaSemana.numero(horario.dia());
                porDia.computeIfAbsent(dia, ignored -> new ArrayList<>())
                        .add(new Bloque(dia, LocalTime.parse(rango[0]), LocalTime.parse(rango[1])));
            }
        }

        for (List<Bloque> dia : porDia.values()) {
            dia.sort(Comparator.comparing(Bloque::inicio));
            for (int i = 1; i < dia.size(); i++) {
                if (dia.get(i - 1).fin().isBefore(dia.get(i).inicio())) {
                    return true;
                }
            }
        }
        return false;
    }

    private record OfertaSeleccionada(
            HorarioResponse1 materia,
            HorarioOfertaResponse oferta
    ) {
    }

    private record Bloque(int dia, LocalTime inicio, LocalTime fin) {
    }
}
