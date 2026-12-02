const express = require('express');
const db = require('../config/db');
const { verificarToken, soloAdmin } = require('../middlewares/auth');

const router = express.Router();

// Todo este archivo es solo para administradores
router.use(verificarToken, soloAdmin);

// GET /api/usuarios
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, nombre, email, rol, creado_en FROM usuarios ORDER BY id'
    );
    res.json(rows);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error del servidor' });
  }
});

// PATCH /api/usuarios/:id/rol
router.patch('/:id/rol', async (req, res) => {
  const { rol } = req.body;

  if (!['usuario', 'admin'].includes(rol)) {
    return res.status(400).json({ errores: { rol: 'El rol debe ser usuario o admin' } });
  }
  if (Number(req.params.id) === req.usuario.id) {
    return res.status(400).json({ errores: { rol: 'No puedes cambiar tu propio rol' } });
  }

  try {
    const [r] = await db.query('UPDATE usuarios SET rol = ? WHERE id = ?', [rol, req.params.id]);
    if (!r.affectedRows) return res.status(404).json({ mensaje: 'Usuario no encontrado' });
    res.json({ id: Number(req.params.id), rol });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error del servidor' });
  }
});

module.exports = router;