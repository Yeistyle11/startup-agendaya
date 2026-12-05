// AgendaYa · reservas para un negocio local (peluquería, barbería, consultorio)
// Problema: el negocio agenda por WhatsApp y en un cuaderno; se cruzan las citas.
// Regla del negocio: no puede haber dos reservas el mismo día a la misma hora.

module.exports = {
  id: "agendaya",
  nombre: "AgendaYa",
  eslogan: "Reserva tu cita sin llamadas ni cuadernos",
  icono: "✂️",
  color: "#2563eb",
  tabla: "reservas",
  titulo: "Nueva reserva",
  tituloLista: "Próximas reservas",
  boton: "Reservar",
  campos: [
    { nombre: "cliente", etiqueta: "Tu nombre", tipo: "texto", requerido: true },
    { nombre: "servicio", etiqueta: "Servicio", tipo: "opcion", requerido: true, opciones: ["Corte", "Barba", "Corte y barba", "Tinte"] },
    { nombre: "fecha", etiqueta: "Fecha", tipo: "fecha", requerido: true, noPasado: true },
    { nombre: "hora", etiqueta: "Hora", tipo: "opcion", requerido: true, opciones: ["9:00", "10:00", "11:00", "14:00", "15:00", "16:00", "17:00"] },
    { nombre: "nota", etiqueta: "Nota para el negocio", tipo: "parrafo", requerido: false },
  ],
  // lpad: "9:00" debe ordenar antes que "10:00"
  orden: "fecha asc, lpad(hora, 5, '0') asc, id asc",
  // Habilita /api/disponibilidad: el frontend bloquea las horas ocupadas
  disponibilidad: { dia: "fecha", franja: "hora" },
  // Respuesta al violar el unique (fecha, hora) de db/agendaya.sql
  mensajeDuplicado: "Ese día y esa hora ya están reservados. Elige otro horario.",
};
