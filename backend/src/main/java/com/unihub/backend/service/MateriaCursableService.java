package com.unihub.backend.service;

import com.unihub.backend.dto.materia.MateriaResponse;
import com.unihub.backend.entity.Estudiante;
import com.unihub.backend.entity.Materia;
import com.unihub.backend.exception.BadRequestException;
import com.unihub.backend.exception.ResourceNotFoundException;
import com.unihub.backend.mapper.MateriaMapper;
import com.unihub.backend.repository.EstudianteRepository;
import com.unihub.backend.repository.MateriaRepository;
import org.springframework.stereotype.Service;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class MateriaCursableService {

    private final MateriaRepository materiaRepository;
    private final EstudianteRepository estudianteRepository;
    private final MateriaMapper materiaMapper;

    public MateriaCursableService(
            MateriaRepository materiaRepository,
            EstudianteRepository estudianteRepository,
            MateriaMapper materiaMapper
    ) {
        this.materiaRepository = materiaRepository;
        this.estudianteRepository = estudianteRepository;
        this.materiaMapper = materiaMapper;
    }

    public List<String> obtenerCarrerasTotales() {
        Set<String> carreras = new LinkedHashSet<>();
        for (Materia materia : materiaRepository.findAll()) {
            if (materia.getCarreraTotal() == null) {
                continue;
            }
            for (String carrera : materia.getCarreraTotal()) {
                if (carrera != null && !carrera.isBlank()) {
                    carreras.add(carrera.trim());
                }
            }
        }
        return new ArrayList<>(carreras);
    }

    public List<MateriaResponse> obtenerMateriasPorCarreraTotal(
            String carreraTotal,
            Long idEstudiante
    ) {
        validarEstudiante(idEstudiante);
        return filtrarPorCarreraTotal(materiaRepository.findAll(), carreraTotal)
                .stream()
                .map(materiaMapper::toResponse)
                .toList();
    }

    public List<Materia> filtrarPorCarreraTotal(
            List<Materia> materias,
            String carreraTotal
    ) {
        if (carreraTotal == null || carreraTotal.isBlank() || materias == null) {
            return List.of();
        }

        String buscada = normalizar(carreraTotal);
        List<Materia> resultado = new ArrayList<>();
        for (Materia materia : materias) {
            if (materia == null || materia.getCarreraTotal() == null) {
                continue;
            }

            boolean pertenece = materia.getCarreraTotal().stream()
                    .filter(carrera -> carrera != null && !carrera.isBlank())
                    .anyMatch(carrera -> normalizar(carrera).equals(buscada));

            if (pertenece) {
                resultado.add(materia);
            }
        }
        return resultado;
    }

    public List<Materia> filtrarMateriasNoAprobadas(
            List<Materia> materias,
            Estudiante estudiante
    ) {
        if (materias == null || estudiante == null) {
            return List.of();
        }

        Set<String> aprobadas = new HashSet<>();
        if (estudiante.getMateriasAprobadas() != null) {
            for (String materia : estudiante.getMateriasAprobadas()) {
                if (materia != null && !materia.isBlank()) {
                    aprobadas.add(normalizar(materia));
                }
            }
        }

        return materias.stream()
                .filter(materia -> materia != null && !aprobadas.contains(normalizar(materia.getCodigo())))
                .toList();
    }

    public List<Materia> filtrarMateriasCursables(List<Materia> materias) {
        if (materias == null || materias.isEmpty()) {
            return List.of();
        }

        Set<String> codigosAnalizados = new HashSet<>();
        for (Materia materia : materias) {
            if (materia != null && materia.getCodigo() != null && !materia.getCodigo().isBlank()) {
                codigosAnalizados.add(normalizar(materia.getCodigo()));
            }
        }

        List<Materia> resultado = new ArrayList<>();
        for (Materia materia : materias) {
            if (materia == null) {
                continue;
            }

            List<String> prerequisitos = prerequisitosNormalizados(materia);
            List<String> pendientes = prerequisitos.stream()
                    .filter(codigosAnalizados::contains)
                    .toList();

            if (pendientes.isEmpty()) {
                resultado.add(materia);
                continue;
            }

            if (pendientes.size() != 1) {
                continue;
            }

            String codigoPendiente = pendientes.getFirst();
            Materia prerequisito = materias.stream()
                    .filter(candidate -> candidate != null && candidate.getCodigo() != null)
                    .filter(candidate -> normalizar(candidate.getCodigo()).equals(codigoPendiente))
                    .findFirst()
                    .orElse(null);

            if (prerequisito == null) {
                continue;
            }

            boolean prerequisitoBloqueado = prerequisitosNormalizados(prerequisito).stream()
                    .anyMatch(codigosAnalizados::contains);

            if (!prerequisitoBloqueado) {
                resultado.add(materia);
            }
        }

        return resultado;
    }

    public List<Materia> obtenerMateriasCursables(
            String carreraTotal,
            Long idEstudiante
    ) {
        Estudiante estudiante = validarEstudiante(idEstudiante);
        List<Materia> deCarrera = filtrarPorCarreraTotal(materiaRepository.findAll(), carreraTotal);
        List<Materia> noAprobadas = filtrarMateriasNoAprobadas(deCarrera, estudiante);
        return filtrarMateriasCursables(noAprobadas);
    }

    private Estudiante validarEstudiante(Long idEstudiante) {
        if (idEstudiante == null) {
            throw new BadRequestException("El id del estudiante es obligatorio");
        }

        return estudianteRepository.findById(idEstudiante)
                .orElseThrow(() -> new ResourceNotFoundException("Estudiante no encontrado"));
    }

    private List<String> prerequisitosNormalizados(Materia materia) {
        if (materia.getPrerequisitos() == null) {
            return List.of();
        }

        return materia.getPrerequisitos().stream()
                .filter(prerequisito -> prerequisito != null && !prerequisito.isBlank())
                .map(this::normalizar)
                .toList();
    }

    private String normalizar(String valor) {
        if (valor == null) {
            return "";
        }

        return Normalizer.normalize(valor, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replaceAll("\\s+", " ")
                .trim()
                .toLowerCase(Locale.ROOT);
    }
}
