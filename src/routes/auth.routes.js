const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const { verificarToken } = require('../middlewares/auth');

const router = express.Router();
const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { nombre, email, password } = req.body;

  const errores = {};
  if (!nombre || nombre.trim().length < 2) errores.nombre = 'El nombre debe tener al menos 2 caracteres';
  if (!email || !emailValido.test(email)) errores.email = 'Ingresa un correo válido';
  if (!password || password.length < 6) errores.password = 'La contraseña debe tener al menos 6 caracteres';
  if (Object.keys(errores).length) return res.status(400).json({ errores });

  try {
    const [existe] = await db.query('SELECT id FROM usuarios WHERE email = ?', [email]);
    if (existe.length) {
      return res.status(400).json({ errores: { email: 'Este correo ya está registrado' } });
    }

    const hash = await bcrypt.hash(password, 10);
    const [r] = await db.query(
      'INSERT INTO usuarios (nombre, email, password) VALUES (?, ?, ?)',
      [nombre.trim(), email, hash]
    );

    res.status(201).json({ id: r.insertId, nombre: nombre.trim(), email, rol: 'usuario' });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error del servidor' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  const errores = {};
  if (!email) errores.email = 'El correo es obligatorio';
  if (!password) errores.password = 'La contraseña es obligatoria';
  if (Object.keys(errores).length) return res.status(400).json({ errores });

  try {
    const [rows] = await db.query('SELECT * FROM usuarios WHERE email = ?', [email]);
    const usuario = rows[0];
    const coincide = usuario && (await bcrypt.compare(password, usuario.password));

    if (!coincide) {
      return res.status(401).json({ mensaje: 'Correo o contraseña incorrectos' });
    }

    const token = jwt.sign(
      { id: usuario.id, rol: usuario.rol },
      process.env.JWT_SECRET,
      { expiresIn: '2h' }
    );

    res.json({
      token,
      usuario: { id: usuario.id, nombre: usuario.nombre, email: usuario.email, rol: usuario.rol }
    });
  } catch (error) {
    res.status(500).json({ mensaje: 'Error del servidor' });
  }
});

// GET /api/auth/perfil
router.get('/perfil', verificarToken, async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT id, nombre, email, rol FROM usuarios WHERE id = ?',
      [req.usuario.id]
    );
    if (!rows.length) return res.status(404).json({ mensaje: 'Usuario no encontrado' });
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ mensaje: 'Error del servidor' });
  }
});

module.exports = router;