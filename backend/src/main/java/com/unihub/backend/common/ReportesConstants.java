package com.unihub.backend.common;

public final class ReportesConstants {

    private ReportesConstants() {
    }

    // Validaciones
    public static final String MATERIAL_OBLIGATORIO = "El material es obligatorio";
    public static final String ESTUDIANTE_NO_EXISTE = "El estudiante no existe";
    public static final String MATERIAL_NO_EXISTE = "El material no existe";
    public static final String REPORTE_PENDIENTE_DUPLICADO = "Ya tienes una solicitud de reporte pendiente para este material";
    public static final String SOLICITUD_NO_EXISTE = "La solicitud de reporte no existe";
    public static final String MATERIAL_ASOCIADO_NO_EXISTE = "El material asociado a la solicitud no existe";
    public static final String SOLO_PENDIENTE = "Solo se puede decidir una solicitud de reporte pendiente";
    public static final String URL_DESCARGA_INVALIDA = "El material no tiene una URL de descarga válida";

    // Actividad - crear
    public static final String ACT_CREAR_TITULO_PREFIX = "Reportaste el material: ";
    public static final String ACT_CREAR_DESCRIPCION = "Tu solicitud de reporte fue enviada y está en estado Pendiente.";

    // Notificación - crear
    public static final String NOTIF_CREAR_TITULO = "Reporte de material enviado";
    public static final String NOTIF_CREAR_MENSAJE_PREFIX = "Tu reporte para \"";
    public static final String NOTIF_CREAR_MENSAJE_SUFFIX = "\" fue enviado y está Pendiente.";

    // Actividad - aceptar
    public static final String ACT_ACEPTAR_TITULO_PREFIX = "Reporte aceptado: ";
    public static final String ACT_ACEPTAR_DESCRIPCION = "Tu solicitud de reporte fue aceptada. El material fue eliminado.";

    // Notificación - aceptar
    public static final String NOTIF_ACEPTAR_TITULO = "Reporte de material aceptado";
    public static final String NOTIF_ACEPTAR_MENSAJE_PREFIX = "Tu reporte para \"";
    public static final String NOTIF_ACEPTAR_MENSAJE_SUFFIX = "\" fue aceptado. El material fue eliminado.";

    // Actividad - rechazar
    public static final String ACT_RECHAZAR_TITULO_PREFIX = "Reporte rechazado: ";
    public static final String ACT_RECHAZAR_DESCRIPCION = "Tu solicitud de reporte fue rechazada.";

    // Notificación - rechazar
    public static final String NOTIF_RECHAZAR_TITULO = "Reporte de material rechazado";
    public static final String NOTIF_RECHAZAR_MENSAJE_PREFIX = "Tu reporte para \"";
    public static final String NOTIF_RECHAZAR_MENSAJE_SUFFIX = "\" fue rechazado.";

    // Cierre por otra solicitud aceptada
    public static final String NOTIF_CIERRE_TITULO = "Reporte de material cerrado";
    public static final String NOTIF_CIERRE_MENSAJE = "El material reportado fue eliminado por otra solicitud aceptada.";
    public static final String ACT_CIERRE_TITULO_PREFIX = "Reporte cerrado: ";
    public static final String ACT_CIERRE_DESCRIPCION = "El material reportado fue eliminado por otra solicitud aceptada.";

    // Referencia notificación
    public static final String REFERENCIA_TIPO = "SOLICITUD_REPORTE";

    // Storage
    public static final String STORAGE_MARCADOR = "/storage/v1/object/public/";
    public static final String LOG_ELIMINAR_ARCHIVO_ERROR = "No se pudo eliminar archivo del material {}: {}";
}
