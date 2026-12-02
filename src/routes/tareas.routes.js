const express = require('express');
const db = require('../config/db');
const { verificarToken } = require('../middlewares/auth');
const { validarTarea } = require('../middlewares/validar');

const router = express.Router();

// Todas las rutas de tareas exigen sesión
router.use(verificarToken);

// Busca la tarea y comprueba que exista (404) y que sea del usuario o admin (403)
async function cargarTarea(req, res, next) {
  try {
    const [rows] = await db.query('SELECT * FROM tareas WHERE id = ?', [req.params.id]);
    if (!rows.length) return res.status(404).json({ mensaje: 'Tarea no encontrada' });

    const tarea = rows[0];
    if (req.usuario.rol !== 'admin' && tarea.usuario_id !== req.usuario.id) {
      return res.status(403).json({ mensaje: 'No tienes permiso sobre esta tarea' });
    }

    req.tarea = tarea;
    next();
  } catch (error) {
    res.status(500).json({ mensaje: 'Error del servidor' });
  }
}

// GET /api/tareas
router.get('/', async (req, res) => {
  try {
    let sql = 'SELECT t.*, u.nombre AS autor FROM tareas t JOIN usuarios u ON u.id = t.usuario_id';
    const params = [];

    if (req.usuario.rol !== 'admin') {
      sql += ' WHERE t.usuario_id = ?';
      params.push(req.usuario.id);
    }

    const [rows] = await db.query(sql + ' ORDER BY t.id DESC', params);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error del servidor' });
  }
});

// GET /api/tareas/:id
router.get('/:id', cargarTarea, (req, res) => {
  res.json(req.tarea);
});

// POST /api/tareas
router.post('/', validarTarea(), async (req, res) => {
  const { titulo, descripcion, estado } = req.body;
  try {
    const [r] = await db.query(
      'INSERT INTO tareas (titulo, descripcion, estado, usuario_id) VALUES (?, ?, ?, ?)',
      [titulo.trim(), descripcion ?? null, estado, req.usuario.id]
    );
    res.status(201).json({
      id: r.insertId,
      titulo: titulo.trim(),
      descripcion: descripcion ?? null,
      estado,
      usuario_id: req.usuario.id
    });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error del servidor' });
  }
});

// PUT /api/tareas/:id  (reemplaza todos los campos)
router.put('/:id', cargarTarea, validarTarea(), async (req, res) => {
  const { titulo, descripcion, estado } = req.body;
  try {
    await db.query(
      'UPDATE tareas SET titulo = ?, descripcion = ?, estado = ? WHERE id = ?',
      [titulo.trim(), descripcion ?? null, estado, req.params.id]
    );
    res.json({ ...req.tarea, titulo: titulo.trim(), descripcion: descripcion ?? null, estado });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error del servidor' });
  }
});

// PATCH /api/tareas/:id  (solo los campos enviados)
router.patch('/:id', cargarTarea, validarTarea(true), async (req, res) => {
  const cambios = {};
  if (req.body.titulo !== undefined) cambios.titulo = req.body.titulo.trim();
  if (req.body.descripcion !== undefined) cambios.descripcion = req.body.descripcion;
  if (req.body.estado !== undefined) cambios.estado = req.body.estado;

  try {
    const campos = Object.keys(cambios).map((c) => `${c} = ?`).join(', ');
    await db.query(`UPDATE tareas SET ${campos} WHERE id = ?`, [...Object.values(cambios), req.params.id]);
    res.json({ ...req.tarea, ...cambios });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error del servidor' });
  }
});

// DELETE /api/tareas/:id
router.delete('/:id', cargarTarea, async (req, res) => {
  try {
    await db.query('DELETE FROM tareas WHERE id = ?', [req.params.id]);
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ mensaje: 'Error del servidor' });
  }
});

module.exports = router;