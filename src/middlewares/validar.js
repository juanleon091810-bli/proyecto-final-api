const ESTADOS = ['pendiente', 'en_progreso', 'completada'];

function revisar(body, parcial) {
  const { titulo, descripcion, estado } = body;
  const errores = {};

  if (!parcial || titulo !== undefined) {
    if (typeof titulo !== 'string' || titulo.trim().length < 3 || titulo.trim().length > 150) {
      errores.titulo = 'El título debe tener entre 3 y 150 caracteres';
    }
  }

  if (descripcion !== undefined && descripcion !== null && typeof descripcion !== 'string') {
    errores.descripcion = 'La descripción debe ser texto';
  }

  if ((!parcial || estado !== undefined) && !ESTADOS.includes(estado)) {
    errores.estado = 'El estado debe ser: pendiente, en_progreso o completada';
  }

  if (parcial && titulo === undefined && descripcion === undefined && estado === undefined) {
    errores.general = 'Envía al menos un campo para actualizar';
  }

  return errores;
}

// validarTarea()      -> exige todo (POST y PUT)
// validarTarea(true)  -> solo valida lo que llegue (PATCH)
function validarTarea(parcial = false) {
  return (req, res, next) => {
    const errores = revisar(req.body, parcial);
    if (Object.keys(errores).length) return res.status(400).json({ errores });
    next();
  };
}

module.exports = { validarTarea };