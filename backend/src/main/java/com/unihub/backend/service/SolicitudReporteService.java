package com.unihub.backend.service;

import com.unihub.backend.common.ReportesConstants;
import com.unihub.backend.dto.reporte.SolicitudReporteRequest;
import com.unihub.backend.dto.reporte.SolicitudReporteResponse;
import com.unihub.backend.entity.ActividadEstudiante;
import com.unihub.backend.entity.Estudiante;
import com.unihub.backend.entity.Material;
import com.unihub.backend.entity.Notificacion;
import com.unihub.backend.entity.SolicitudReporte;
import com.unihub.backend.exception.BadRequestException;
import com.unihub.backend.exception.ResourceNotFoundException;
import com.unihub.backend.mapper.SolicitudReporteMapper;
import com.unihub.backend.repository.ActividadEstudianteRepository;
import com.unihub.backend.repository.EstudianteRepository;
import com.unihub.backend.repository.MaterialRepository;
import com.unihub.backend.repository.SolicitudMaterialRepository;
import com.unihub.backend.repository.SolicitudReporteRepository;
import com.unihub.backend.service.almacenamiento.AlmacenamientoArchivos;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

@Service
public class SolicitudReporteService {

    private static final ZoneId ZONA_HORARIA_BOLIVIA = ZoneId.of("America/La_Paz");

    private final SolicitudReporteRepository solicitudReporteRepository;
    private final MaterialRepository materialRepository;
    private final EstudianteRepository estudianteRepository;
    private final ActividadEstudianteRepository actividadEstudianteRepository;
    private final SolicitudMaterialRepository solicitudMaterialRepository;
    private final NotificacionService notificacionService;
    private final AlmacenamientoArchivos almacenamiento;
    private final SolicitudReporteMapper mapper;

    public SolicitudReporteService(
            SolicitudReporteRepository solicitudReporteRepository,
            MaterialRepository materialRepository,
            EstudianteRepository estudianteRepository,
            ActividadEstudianteRepository actividadEstudianteRepository,
            SolicitudMaterialRepository solicitudMaterialRepository,
            NotificacionService notificacionService,
            AlmacenamientoArchivos almacenamiento,
            SolicitudReporteMapper mapper
    ) {
        this.solicitudReporteRepository = solicitudReporteRepository;
        this.materialRepository = materialRepository;
        this.estudianteRepository = estudianteRepository;
        this.actividadEstudianteRepository = actividadEstudianteRepository;
        this.solicitudMaterialRepository = solicitudMaterialRepository;
        this.notificacionService = notificacionService;
        this.almacenamiento = almacenamiento;
        this.mapper = mapper;
    }

    @Transactional
    public SolicitudReporteResponse crear(SolicitudReporteRequest request) {
        if (request == null || request.idMaterial() == null || request.idMaterial() <= 0) {
            throw new BadRequestException(ReportesConstants.MATERIAL_OBLIGATORIO);
        }
        if (request.idEstudiante() == null || request.idEstudiante() <= 0) {
            throw new BadRequestException(ReportesConstants.ESTUDIANTE_NO_EXISTE);
        }

        Estudiante estudiante = estudianteRepository.findById(request.idEstudiante())
                .orElseThrow(() -> new ResourceNotFoundException(ReportesConstants.ESTUDIANTE_NO_EXISTE));
        Material material = materialRepository.findById(request.idMaterial())
                .orElseThrow(() -> new ResourceNotFoundException(ReportesConstants.MATERIAL_NO_EXISTE));

        if (solicitudReporteRepository.existsByMaterialIdAndEstudianteIdAndEstado(
                material.getId(), estudiante.getId(), SolicitudReporte.EstadoSolicitudReporte.PENDIENTE)) {
            throw new BadRequestException(ReportesConstants.REPORTE_PENDIENTE_DUPLICADO);
        }

        // El título se obtiene del material (la frontend solo envía el id)
        SolicitudReporte solicitud = solicitudReporteRepository.save(
                new SolicitudReporte(material.getTitulo(), material, estudiante)
        );

        registrarActividad(estudiante, material,
                ReportesConstants.ACT_CREAR_TITULO_PREFIX + material.getTitulo(),
                ReportesConstants.ACT_CREAR_DESCRIPCION,
                ActividadEstudiante.EstadoActividad.PENDIENTE);

        notificacionService.crear(
                estudiante,
                Notificacion.TipoNotificacion.REPORTE_MATERIAL_CREADO,
                ReportesConstants.NOTIF_CREAR_TITULO,
                ReportesConstants.NOTIF_CREAR_MENSAJE_PREFIX + material.getTitulo() + ReportesConstants.NOTIF_CREAR_MENSAJE_SUFFIX,
                ReportesConstants.REFERENCIA_TIPO,
                solicitud.getId()
        );

        return mapper.toResponse(solicitud);
    }

    @Transactional(readOnly = true)
    public List<SolicitudReporteResponse> obtenerPendientes() {
        return solicitudReporteRepository.findByEstadoOrderByIdAsc(SolicitudReporte.EstadoSolicitudReporte.PENDIENTE)
                .stream()
                .map(mapper::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SolicitudReporteResponse> obtenerTodas() {
        return solicitudReporteRepository.findAll().stream()
                .map(mapper::toResponse)
                .toList();
    }

    @Transactional
    public SolicitudReporteResponse aceptar(Long idSolicitud) {
        SolicitudReporte solicitud = obtenerPendiente(idSolicitud);
        Material material = solicitud.getMaterial();
        if (material == null) {
            throw new ResourceNotFoundException(ReportesConstants.MATERIAL_ASOCIADO_NO_EXISTE);
        }

        // Capturar datos antes de borrar
        Estudiante estudiante = solicitud.getEstudiante();
        String tituloMaterial = material.getTitulo();
        Long materialId = material.getId();
        String linkMaterial = material.getLinkMaterial();

        solicitud.aceptar();
        solicitud.desvincularMaterial();
        solicitudReporteRepository.save(solicitud);

        // Desvincular todas las solicitudes de reporte que apunten al mismo material.
        // La BD no permite dejar referencias colgantes al eliminar el material.
        desvincularReportesDelMaterial(materialId, solicitud.getId());
        solicitudReporteRepository.flush();

        // Eliminar las solicitudes_material (flujo de subida/aprobación) que referencien
        // este material. No se puede poner id_material en null: la columna es NOT NULL en la BD.
        eliminarSolicitudesMaterialDelMaterial(materialId);

        // Eliminar archivo del bucket (best-effort: no bloquear la aceptación)
        eliminarArchivoMaterial(linkMaterial, materialId);

        // Eliminar el material de la BD
        materialRepository.delete(material);

        registrarActividad(estudiante, null,
                ReportesConstants.ACT_ACEPTAR_TITULO_PREFIX + tituloMaterial,
                ReportesConstants.ACT_ACEPTAR_DESCRIPCION,
                ActividadEstudiante.EstadoActividad.APROBADA);

        notificacionService.crear(
                estudiante,
                Notificacion.TipoNotificacion.REPORTE_MATERIAL_ACEPTADO,
                ReportesConstants.NOTIF_ACEPTAR_TITULO,
                ReportesConstants.NOTIF_ACEPTAR_MENSAJE_PREFIX + tituloMaterial + ReportesConstants.NOTIF_ACEPTAR_MENSAJE_SUFFIX,
                ReportesConstants.REFERENCIA_TIPO,
                solicitud.getId()
        );

        return mapper.toResponse(solicitud);
    }

    @Transactional
    public SolicitudReporteResponse rechazar(Long idSolicitud) {
        SolicitudReporte solicitud = obtenerPendiente(idSolicitud);
        solicitud.rechazar();
        solicitudReporteRepository.save(solicitud);

        Estudiante estudiante = solicitud.getEstudiante();
        String tituloMaterial = solicitud.getMaterial() != null ? solicitud.getMaterial().getTitulo() : solicitud.getTitulo();

        registrarActividad(estudiante, solicitud.getMaterial(),
                ReportesConstants.ACT_RECHAZAR_TITULO_PREFIX + tituloMaterial,
                ReportesConstants.ACT_RECHAZAR_DESCRIPCION,
                ActividadEstudiante.EstadoActividad.RECHAZADA);

        notificacionService.crear(
                estudiante,
                Notificacion.TipoNotificacion.REPORTE_MATERIAL_RECHAZADO,
                ReportesConstants.NOTIF_RECHAZAR_TITULO,
                ReportesConstants.NOTIF_RECHAZAR_MENSAJE_PREFIX + tituloMaterial + ReportesConstants.NOTIF_RECHAZAR_MENSAJE_SUFFIX,
                ReportesConstants.REFERENCIA_TIPO,
                solicitud.getId()
        );

        return mapper.toResponse(solicitud);
    }

    private SolicitudReporte obtenerPendiente(Long idSolicitud) {
        SolicitudReporte solicitud = solicitudReporteRepository.findById(idSolicitud)
                .orElseThrow(() -> new ResourceNotFoundException(ReportesConstants.SOLICITUD_NO_EXISTE));
        if (solicitud.getEstado() != SolicitudReporte.EstadoSolicitudReporte.PENDIENTE) {
            throw new BadRequestException(ReportesConstants.SOLO_PENDIENTE);
        }
        return solicitud;
    }

    private void desvincularReportesDelMaterial(Long materialId, Long idSolicitudActual) {
        // Todas las solicitudes de reporte que apunten al mismo material deben perder
        // la referencia, no solo las pendientes, porque el material va a desaparecer.
        solicitudReporteRepository.findAll().stream()
                .filter(s -> !s.getId().equals(idSolicitudActual))
                .filter(s -> s.getMaterial() != null && materialId.equals(s.getMaterial().getId()))
                .forEach(s -> {
                    boolean pendiente = s.getEstado() == SolicitudReporte.EstadoSolicitudReporte.PENDIENTE;
                    if (pendiente) {
                        s.rechazar();
                    }
                    s.desvincularMaterial();
                    solicitudReporteRepository.save(s);

                    if (pendiente) {
                        Estudiante est = s.getEstudiante();
                        notificacionService.crear(est,
                                Notificacion.TipoNotificacion.REPORTE_MATERIAL_RECHAZADO,
                                ReportesConstants.NOTIF_CIERRE_TITULO,
                                ReportesConstants.NOTIF_CIERRE_MENSAJE,
                                ReportesConstants.REFERENCIA_TIPO, s.getId());
                        registrarActividad(est, null,
                                ReportesConstants.ACT_CIERRE_TITULO_PREFIX + s.getTitulo(),
                                ReportesConstants.ACT_CIERRE_DESCRIPCION,
                                ActividadEstudiante.EstadoActividad.RECHAZADA);
                    }
                });
    }

    private void eliminarSolicitudesMaterialDelMaterial(Long materialId) {
        // La columna solicitudes_material.id_material es NOT NULL en la BD, así que
        // no se puede desvincular. Se elimina la fila antes de borrar el material.
        solicitudMaterialRepository.findByMaterialId(materialId).forEach(solicitudMaterialRepository::delete);
        solicitudMaterialRepository.flush();
    }

    private void eliminarArchivoMaterial(String linkMaterial, Long materialId) {
        if (linkMaterial == null || linkMaterial.isBlank()) {
            return;
        }
        try {
            almacenamiento.eliminar(extraerRuta(linkMaterial));
        } catch (RuntimeException e) {
            // No bloquear la aceptación por un fallo de storage; el registro DB es la fuente de verdad.
            LoggerFactory.getLogger(SolicitudReporteService.class)
                    .warn(ReportesConstants.LOG_ELIMINAR_ARCHIVO_ERROR, materialId, e.getMessage());
        }
    }

    private String extraerRuta(String link) {
        if (link == null) {
            throw new IllegalStateException(ReportesConstants.URL_DESCARGA_INVALIDA);
        }
        int inicio = link.indexOf(ReportesConstants.STORAGE_MARCADOR);
        if (inicio < 0) {
            throw new IllegalStateException(ReportesConstants.URL_DESCARGA_INVALIDA);
        }
        String resto = link.substring(inicio + ReportesConstants.STORAGE_MARCADOR.length()).split("[?#]", 2)[0];
        int barra = resto.indexOf('/');
        if (barra < 0 || barra == resto.length() - 1) {
            throw new IllegalStateException(ReportesConstants.URL_DESCARGA_INVALIDA);
        }
        return resto.substring(barra + 1);
    }

    private void registrarActividad(Estudiante estudiante, Material material, String titulo, String descripcion,
                                    ActividadEstudiante.EstadoActividad estado) {
        ActividadEstudiante actividad = new ActividadEstudiante(
                estudiante,
                titulo,
                descripcion,
                LocalDateTime.now(ZONA_HORARIA_BOLIVIA),
                estado
        );
        if (material != null) {
            actividad.setIdMaterial(material.getId());
        }
        actividadEstudianteRepository.save(actividad);
    }
}
