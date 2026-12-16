package com.unihub.backend.common;

public final class Constants {

    private Constants() {
    }

	// CALIFICACION DOCENTES
	public static final class CalificacionDocente {

	private CalificacionDocente() {
	}

	// Base = CALIFICACION DOCENTES
	public static final String BASE = "/api/calificacion-docente";

	// Crear calificacion docente
	public static final String CREAR_URL = BASE;
	// Que necesita: idDocente, idMateria, idEstudiante, claridadExplicaciones, metodologia, relacionClasesEvaluaciones y gestion.
	// Que devuelve: la calificacion creada.

	// Obtener promedios de todos los docentes de una materia
	public static final String PROMEDIOS_POR_MATERIA_URL = BASE + "/materia/{idMateria}/docentes";
	// Que necesita: idMateria
	// Que devuelve: Lista de promedios agrupados por cada docente dentro de la materia

	// Obtener la calificacion de un estudiante para un docente en una materia
	public static final String OBTENER_POR_ESTUDIANTE_URL = BASE + "/estudiante/{idEstudiante}/docente/{idDocente}/materia/{idMateria}";
	// Que necesita: idEstudiante, idDocente e idMateria
	// Que devuelve: CalificacionDocenteResponse de ese estudiante en ese docente y materia

	// Actualizar calificacion
	public static final String ACTUALIZAR_URL = OBTENER_POR_ESTUDIANTE_URL;
	// Que necesita: OBTENER_POR_ESTUDIANTE_REQUIERE + body con los nuevos valores de calificacion
	// Que devuelve: "CalificacionDocenteResponse actualizado";

	// Eliminar calificacion
	public static final String ELIMINAR_URL = OBTENER_POR_ESTUDIANTE_URL;
	// Que necesita: OBTENER_POR_ESTUDIANTE_REQUIERE
	// Que devuelve: "204 No Content si se elimina; 404 si no existe"

	// Obtener gestiones disponibles de una materia
	public static final String GESTIONES_POR_MATERIA_URL = BASE + "/materia/{idMateria}/gestiones";
	// Que necesita: idMateria
	// Que devuelve: Lista de gestiones con calificaciones 
		

	// Filtrar promedios por una gestion
	public static final String PROMEDIOS_POR_GESTION_URL = BASE + "/materia/{idMateria}/periodo/{gestion}";
	// Que necesita: idMateria y gestion
	// Que devuelve: Lista de promedios por docente filtrados

	// Filtrar promedios por un rango de gestiones
	public static final String PROMEDIOS_POR_RANGO_URL = BASE + "/materia/{idMateria}/periodo/rango";
	// Que necesita: idMateria, desde y hasta
	// Que devuelve: Lista de promedios por docente filtrados

    }

	// CALIFICACION MATERIA
	public static final class CalificacionMateria {

	private CalificacionMateria() {
	}

	// Base = CALIFICACION MATERIA
	public static final String BASE = "/api/calificacion-materia";

	// Crear calificacion materia
	public static final String CREAR_URL = BASE;
	// Que necesita: idEstudiante, idMateria y los valores de calificacion (nota, gestion)
	// Que devuelve: la calificacion creada.

	// Obtener promedios de una materia
	public static final String PROMEDIOS_POR_MATERIA_URL = BASE + "/materia/{idMateria}";
	// Que necesita: idMateria
	// Que devuelve: CalificacionMateriaPromedioResponse con el promedio de la materia (404 si no existe)

	// Obtener promedios de todas las materias
	public static final String PROMEDIOS_MATERIAS_URL = BASE + "/promedios/materias";
	// Que necesita: nada
	// Que devuelve: Lista de CalificacionMateriaPromedioMateriaResponse

	// Obtener la calificacion de un estudiante en una materia
	public static final String OBTENER_POR_ESTUDIANTE_URL = BASE + "/estudiante/{idEstudiante}/materia/{idMateria}";
	// Que necesita: idEstudiante e idMateria
	// Que devuelve: CalificacionMateriaResponse de ese estudiante en esa materia

	// Actualizar calificacion
	public static final String ACTUALIZAR_URL = OBTENER_POR_ESTUDIANTE_URL;
	// Que necesita: idEstudiante, idMateria + body con los nuevos valores de calificacion
	// Que devuelve: CalificacionMateriaResponse actualizado (404 si no existe)

	// Eliminar calificacion
	public static final String ELIMINAR_URL = OBTENER_POR_ESTUDIANTE_URL;
	// Que necesita: idEstudiante e idMateria
	// Que devuelve: 204 No Content si se elimina; 404 si no existe

	// Obtener promedios de una gestion
	public static final String PROMEDIOS_POR_GESTION_URL = BASE + "/periodo/{gestion}";
	// Que necesita: gestion
	// Que devuelve: CalificacionMateriaPromedioResponse con las materias filtradas por gestion (404 si no existe)

	// Obtener gestiones disponibles
	public static final String GESTIONES_URL = BASE + "/gestiones";
	// Que necesita: nada
	// Que devuelve: Lista de gestiones disponibles

	// Obtener promedios por un rango de gestiones
	public static final String PROMEDIOS_POR_RANGO_URL = BASE + "/periodo/rango";
	// Que necesita: desde y hasta
	// Que devuelve: CalificacionMateriaPromedioResponse filtrado por el rango de gestiones (404 si no existe)

	}

	// DOCENTES
	public static final class Docente {

	private Docente() {
	}

	// Base = DOCENTES
	public static final String BASE = "/api/docentes";

	// Agregar un docente
	public static final String AGREGAR_URL = BASE;
	// Que necesita: body DocenteRequest (nombre, ...)
	// Que devuelve: DocenteResponse creado

	// Obtener docentes de una materia
	public static final String POR_MATERIA_URL = BASE + "/materia/{idMateria}";
	// Que necesita: idMateria
	// Que devuelve: Lista de DocenteResponse de esa materia

	}

	// DOCENTE MATERIA
	public static final class DocenteMateria {

	private DocenteMateria() {
	}

	// Base = DOCENTE MATERIA
	public static final String BASE = "/api/docente-materia";

	// Crear relacion docente-materia
	public static final String CREAR_URL = BASE;
	// Que necesita: body DocenteMateriaRequest (idDocente, idMateria, ...)
	// Que devuelve: DocenteMateriaResponse creado


	}

	// ESTUDIANTES
	public static final class Estudiante {

	private Estudiante() {
	}

	// Base = ESTUDIANTES
	public static final String BASE = "/api/estudiantes";

	// Consultar los materiales del estudiante autenticado
	public static final String MIS_MATERIALES_URL = BASE + "/me/materiales";

	// Registrar un estudiante
	public static final String REGISTRAR_URL = BASE;
	// Que necesita: body EstudianteRequest
	// Que devuelve: EstudianteResponse creado

	// Actualizar un estudiante
	public static final String ACTUALIZAR_URL = BASE + "/{id}";
	// Que necesita: id y body EstudianteActualizacionRequest
	// Que devuelve: EstudianteResponse actualizado

	// Obtener el telefono de un estudiante
	public static final String TELEFONO_URL = BASE + "/{id}/telefono";
	// Que necesita: id del estudiante
	// Que devuelve: EstudianteTelefonoResponse con el telefono

	// Iniciar sesion de un estudiante
	public static final String LOGIN_URL = BASE + "/login";
	// Que necesita: body EstudianteLoginRequest (correo, ...)
	// Que devuelve: EstudianteLoginResponse con sesion/token

	// Obtener y actualizar las materias aprobadas de un estudiante
	public static final String MATERIAS_APROBADAS_URL = BASE + "/{id}/materias-aprobadas";
	// GET: id del estudiante y query opcional carrera
	// PUT: id del estudiante y body EstudianteMateriasAprobadasRequest (lista de materias)
	// Que devuelve: EstudianteMateriasAprobadasResponse con la lista actualizada y las materias de la carrera
	// Eliminar una materia aprobada de un estudiante
	public static final String ELIMINAR_MATERIA_APROBADA_URL = MATERIAS_APROBADAS_URL + "/{materia}";

	// Solicitar recuperación de contraseña.
	public static final String SOLICITAR_RECUPERACION_URL = BASE + "/recuperar-contrasena/solicitar";

	// Confirmar recuperación de contraseña.
	public static final String CONFIRMAR_RECUPERACION_URL = BASE + "/recuperar-contrasena/confirmar";

	}

	// MATERIAS
	public static final class Materia {

	private Materia() {
	}

	// Base = MATERIAS
	public static final String BASE = "/api/materias";

	// Obtener carreras
	public static final String CARRERAS_URL = BASE + "/carreras";
	// Que necesita: nada
	// Que devuelve: Lista de carreras

	// Obtener materias (con filtros opcionales)
	public static final String OBTENER_URL = BASE;
	// Que necesita: nombre, carrera y semestre (todos opcionales)
	// Que devuelve: Lista de MateriaResponse filtrada

	// Obtener las carreras totales declaradas en las materias
	public static final String CARRERAS_TOTALES_URL = BASE + "/carreras-totales";
	// Que necesita: nada
	// Que devuelve: Lista de nombres de carrera_total sin repetir

	// Filtrar materias por carrera_total (el id del estudiante se valida)
	public static final String POR_CARRERA_TOTAL_URL = BASE + "/por-carrera-total";
	// Que necesita: carreraTotal e idEstudiante como parámetros de consulta
	// Que devuelve: Lista de MateriaResponse de esa carrera_total

	}

	// HORARIOS
	public static final class Horario {

	private Horario() {
	}

	// Base = HORARIOS
	public static final String BASE = "/api/horarios";

	// Normalizar materias crudas de entrada
	public static final String OBTENER_DATOS_URL = BASE + "/obtenerDatos";
	// Que necesita: body Lista de HorarioMateriaRequest
	// Que devuelve: HorarioNormalizacionResponse con las materias normalizadas

	// Generar horarios
	public static final String GENERAR_URL = BASE + "/generarhorarios";
	// Que necesita: body HorarioGeneracionRequest
	// Que devuelve: Lista de HorarioResponse2 con los horarios generados

	// Obtener horarios crudos de las materias que el estudiante puede cursar
	public static final String MATERIAS_AUTOMATICAS_URL = BASE + "/materias-automaticas";
	// Que necesita: carreraTotal e idEstudiante como parámetros de consulta
	// Que devuelve: Lista de HorarioMateriaRequest lista para obtenerDatos

	// Generar horarios mediante Gemini a partir de materias ya normalizadas
	public static final String GENERAR_IA_URL = BASE + "/generar-ia";
	// Que necesita: body HorarioGeneracionRequest
	// Que devuelve: Lista de HorarioResponse2 con los horarios generados
	}

	// HORARIOS MATERIA
	public static final class HorariosMateria {

	private HorariosMateria() {
	}

	// Base = HORARIOS MATERIA
	public static final String BASE = "/api/horarios-materia";

	// Cargar el horario crudo de una materia
	public static final String CREAR_URL = BASE;
	// Que necesita: body HorariosMateriaCargaRequest
	// Que devuelve: HorariosMateriaResponse guardado

	// Listar los horarios crudos almacenados
	public static final String LISTAR_URL = BASE;
	// Que necesita: nada
	// Que devuelve: Lista de HorariosMateriaResponse

	}

	// TEST
	public static final class Test {

	private Test() {
	}

	//================================================================//
	// Base = TEST
	public static final String BASE = "/api/test";
	// Que necesita: nada
	// Que devuelve: mensaje de estado de la API

	//================================================================//

	}

	// AYUDANTE MATERIA
	public static final class AyudanteMateria {

	private AyudanteMateria() {
	}

	// Base = AYUDANTE MATERIA
	public static final String BASE = "/api/ayudante-materia";

	// Crear solicitud de ayudante
	public static final String CREAR_URL = BASE;
	// Que necesita: body AyudanteMateriaRequest (idEstudiante, idMateria, horario)
	// Que devuelve: AyudanteMateriaResponse creado

	// Obtener ayudantes aprobados de una materia
	public static final String POR_MATERIA_APROBADOS_URL = BASE + "/materia/{idMateria}/aprobados";
	// Que necesita: idMateria
	// Que devuelve: Lista de AyudanteMateriaResponse con estado APROBADO

	// Dejar de ser ayudante
	public static final String DEJAR_URL = BASE + "/{idAyudanteMateria}/estudiante/{idEstudiante}";
	// Que necesita: idAyudanteMateria, idEstudiante
	// Que devuelve: 204 No Content

	// Aprobar solicitud de ayudante (admin)
	public static final String APROBAR_URL = BASE + "/{idAyudanteMateria}/aprobar";
	// Que necesita: idAyudanteMateria
	// Que devuelve: AyudanteMateriaResponse actualizado

	// Rechazar solicitud de ayudante (admin)
	public static final String RECHAZAR_URL = BASE + "/{idAyudanteMateria}/rechazar";
	// Que necesita: idAyudanteMateria
	// Que devuelve: AyudanteMateriaResponse actualizado

	// Obtener solicitudes pendientes (admin)
	public static final String PENDIENTES_URL = BASE + "/pendientes";
	// Que necesita: nada
	// Que devuelve: Lista de AyudanteMateriaResponse con estado PENDIENTE

	}

	// SOLICITUD AYUDANTE
	public static final class SolicitudAyudante {

	private SolicitudAyudante() {
	}

	// Base = SOLICITUD AYUDANTE
	public static final String BASE = "/api/solicitud-ayudante";

	// Obtener todas las solicitudes de ayudante
	public static final String TODAS_URL = BASE;
	// Que necesita: nada
	// Que devuelve: Lista de SolicitudAyudanteResponse

	// Solicitar ser ayudante
	public static final String CREAR_URL = BASE;
	// Que necesita: body SolicitudAyudanteRequest (idEstudiante, idMateria, motivo, calificacion, horarios)
	// Que devuelve: SolicitudAyudanteResponse creado

	// Obtener solicitudes de un estudiante
	public static final String POR_ESTUDIANTE_URL = BASE + "/estudiante/{idEstudiante}";
	// Que necesita: idEstudiante
	// Que devuelve: Lista de SolicitudAyudanteResponse

	// Obtener solicitudes de una materia
	public static final String POR_MATERIA_URL = BASE + "/materia/{idMateria}";
	// Que necesita: idMateria
	// Que devuelve: Lista de SolicitudAyudanteResponse

	// Obtener solicitudes pendientes (admin)
	public static final String PENDIENTES_URL = BASE + "/pendientes";
	// Que necesita: nada
	// Que devuelve: Lista de SolicitudAyudanteResponse con estado PENDIENTE

	// Aprobar solicitud (admin)
	public static final String APROBAR_URL = BASE + "/{idSolicitud}/aprobar";
	// Que necesita: idSolicitud
	// Que devuelve: SolicitudAyudanteResponse actualizado

	// Rechazar solicitud (admin)
	public static final String RECHAZAR_URL = BASE + "/{idSolicitud}/rechazar";
	// Que necesita: idSolicitud
	// Que devuelve: SolicitudAyudanteResponse actualizado

	}

	// SOLICITUD MATERIAL
	public static final class SolicitudMaterial {

	private SolicitudMaterial() {
	}

	// Base = SOLICITUD MATERIAL
	public static final String BASE = "/api/solicitud-material";

	// Obtener todas las solicitudes de material
	public static final String TODAS_URL = BASE;
	// Que necesita: nada
	// Que devuelve: Lista de SolicitudMaterialResponse

	// Obtener solicitudes de material pendientes
	public static final String PENDIENTES_URL = BASE + "/pendientes";
	// Que necesita: nada
	// Que devuelve: Lista de SolicitudMaterialResponse con estado PENDIENTE

	// Aprobar solicitud y activar el material asociado
	public static final String APROBAR_URL = BASE + "/{idSolicitud}/aprobar";
	// Que necesita: idSolicitud
	// Que devuelve: SolicitudMaterialResponse actualizado

	// Rechazar solicitud y rechazar el material asociado
	public static final String RECHAZAR_URL = BASE + "/{idSolicitud}/rechazar";
	// Que necesita: idSolicitud
	// Que devuelve: SolicitudMaterialResponse actualizado

	public static final String ELIMINAR_URL = BASE + "/{idSolicitud}";
	// Que necesita: idSolicitud de una solicitud pendiente

	}

	// SOLICITUD REPORTE (reportar material publicado)
	public static final class SolicitudReporte {

	private SolicitudReporte() {
	}

	// Base = SOLICITUD REPORTE
	public static final String BASE = "/api/solicitud-reporte";

	// Crear una solicitud de reporte (estudiante autenticado)
	public static final String CREAR_URL = BASE;
	// Que necesita: body SolicitudReporteRequest (idMaterial). JWT del estudiante.
	// Que devuelve: SolicitudReporteResponse creada (estado PENDIENTE)

	// Obtener todas las solicitudes de reporte (admin)
	public static final String TODAS_URL = BASE;
	// Que necesita: nada (admin)
	// Que devuelve: Lista de SolicitudReporteResponse

	// Obtener solicitudes de reporte pendientes (admin)
	public static final String PENDIENTES_URL = BASE + "/pendientes";
	// Que necesita: nada (admin)
	// Que devuelve: Lista de SolicitudReporteResponse con estado PENDIENTE

	// Aceptar solicitud de reporte (admin) -> elimina el material y su archivo
	public static final String ACEPTAR_URL = BASE + "/{idSolicitud}/aceptar";
	// Que necesita: idSolicitud (admin)
	// Que devuelve: SolicitudReporteResponse actualizado

	// Rechazar solicitud de reporte (admin)
	public static final String RECHAZAR_URL = BASE + "/{idSolicitud}/rechazar";
	// Que necesita: idSolicitud (admin)
	// Que devuelve: SolicitudReporteResponse actualizado

	}

	// NOTIFICACIONES
	public static final class Notificacion {

	private Notificacion() {
	}

	// Base = NOTIFICACIONES
	public static final String BASE = "/api/notificaciones";

	// Obtener notificaciones del usuario autenticado
	public static final String LISTAR_URL = BASE;
	// Que necesita: page, size
	// Que devuelve: NotificacionesPageResponse

	// Rutas relativas: el controller ya aplica BASE mediante @RequestMapping.
	// Obtener cantidad de notificaciones no leídas
	public static final String CONTAR_NO_LEIDAS_URL = "/no-leidas/count";
	// Que necesita: nada
	// Que devuelve: NotificacionesCountResponse

	// Marcar una notificación como leída
	public static final String LEER_URL = "/{id}/leer";
	// Que necesita: id
	// Que devuelve: 204 No Content

	// Marcar todas como leídas
	public static final String LEER_TODAS_URL = "/leer-todas";
	// Que necesita: nada
	// Que devuelve: 204 No Content

	}

	// SOLICITUD AYUDA
	public static final class SolicitudAyuda {
	private SolicitudAyuda() {
	}

	// Base = SOLICITUD AYUDA
	public static final String BASE = "/api/solicitud-ayuda";

	// Solicitar ayuda
	public static final String CREAR_URL = BASE;
	// Que necesita: body SolicitudAyudaRequest (idEstudiante, idAyudante, idMateria, peticion)
	// Que devuelve: SolicitudAyudaResponse creado

	// Obtener solicitudes de un ayudante
	public static final String POR_AYUDANTE_URL = BASE + "/ayudante/{idAyudante}";
	// Que necesita: idAyudante
	// Que devuelve: Lista de SolicitudAyudaResponse

	// Obtener solicitudes pendientes de un ayudante
	public static final String PENDIENTES_POR_AYUDANTE_URL = BASE + "/ayudante/{idAyudante}/pendientes";
	// Que necesita: idAyudante
	// Que devuelve: Lista de SolicitudAyudaResponse con estado PENDIENTE

	// Obtener solicitudes de un estudiante
	public static final String POR_ESTUDIANTE_URL = BASE + "/estudiante/{idEstudiante}";
	// Que necesita: idEstudiante
	// Que devuelve: Lista de SolicitudAyudaResponse

	// Resolver solicitud (ayudante)
	public static final String RESOLVER_URL = BASE + "/{idSolicitud}/resolver";
	// Que necesita: idSolicitud
	// Que devuelve: SolicitudAyudaResponse actualizado

	// Cancelar solicitud (estudiante)
	public static final String CANCELAR_URL = BASE + "/{idSolicitud}/estudiante/{idEstudiante}/cancelar";
	// Que necesita: idSolicitud, idEstudiante
	// Que devuelve: SolicitudAyudaResponse actualizado

	}

	// MATERIAL ACADÉMICO
	public static final class Material {

	private Material() {
	}

	// Base = MATERIAL
	public static final String BASE = "/api/material";

	// Subir material académico (multipart/form-data)
	public static final String SUBIR_URL = "/subir";
	// Que necesita: documento, titulo, descripcion, idMateria, idDocente,
	//               idEstudiante y semestreIngresado (opcional)
	// Que devuelve: MaterialSubidoResponse con el material y su solicitud en estado PENDIENTE
	// Es público: no requiere JWT.

	// Obtener materiales de una materia
	public static final String POR_MATERIA_URL = "/materia/{idMateria}";
	// Que necesita: idMateria; filtros opcionales idDocente, semestre y tipo
	// Que devuelve: Lista de MaterialResponse con todos los campos, incluido linkMaterial
	// Es público: no requiere JWT.

	// Descargar el archivo de un material
	public static final String DESCARGAR_URL = "/{idMaterial}/descargar";
	// Que necesita: idMaterial
	// Que devuelve: bytes del archivo con Content-Disposition: attachment
	// Es público: no requiere JWT.

	// Obtener materiales aprobados (estado ACTIVO)
	public static final String APROBADOS_URL = "/aprobados";
	// Que necesita: nada
	// Que devuelve: Lista de MaterialResponse con estado ACTIVO
	// Es público: no requiere JWT.

	}

	// ACTIVIDAD ESTUDIANTE
	public static final class ActividadEstudiante {

	private ActividadEstudiante() {
	}

	// Base = ACTIVIDAD ESTUDIANTE
	public static final String BASE = "/api/actividad-estudiante";

	// Insertar una actividad de estudiante
	public static final String INSERTAR_URL = BASE;
	// Que necesita: body ActividadEstudianteRequest (idEstudiante, titulo, descripcion, estado)
	// Que devuelve: ActividadEstudianteResponse creada

	// Actualizar una actividad de estudiante
	public static final String ACTUALIZAR_URL = BASE + "/{id}";
	// Que necesita: id y body ActividadEstudianteActualizacionRequest (titulo, descripcion, estado)
	// Que devuelve: ActividadEstudianteResponse actualizada

	// Mostrar las actividades de un estudiante
	public static final String POR_ESTUDIANTE_URL = BASE + "/estudiante/{idEstudiante}";
	// Que necesita: idEstudiante
	// Que devuelve: Lista de ActividadEstudianteResponse ordenada por fecha descendente

	}

	// RESUMEN MATERIA
	public static final class ResumenMateria {

	private ResumenMateria() {
	}

	// Base = RESUMEN MATERIA
	public static final String BASE = "/api/resumen-materias";

	// Actualizar resumenes de materias
	public static final String ACTUALIZAR_URL = BASE + "/actualizar";
	// Que necesita: nada
	// Que devuelve: ResumenMateriaResponse con el resultado de la actualizacion

	// Obtener todos los resumenes de materias
	public static final String OBTENER_TODOS_URL = BASE;
	// Que necesita: nada
	// Que devuelve: Lista de ResumenMateriasResponse

	}

}
