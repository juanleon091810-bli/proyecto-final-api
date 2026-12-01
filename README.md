# Proyecto Final API: Gestor de Tareas

API REST hecha con **Node.js y Express**, conectada a una base de datos **MySQL**. Permite registrar usuarios, iniciar sesión con **JWT** y gestionar tareas (CRUD completo) con permisos según el rol del usuario (`usuario` o `admin`).

Este repositorio es el **back-end** del proyecto final de Programación Web. El front-end vive en otro repositorio (`proyecto-final-front`) y consume esta API con `fetch`.

## Tabla de contenido

1. [Características](#características)
2. [Tecnologías](#tecnologías)
3. [Requisitos](#requisitos)
4. [Instalación](#instalación)
5. [Variables de entorno](#variables-de-entorno)
6. [Estructura del proyecto](#estructura-del-proyecto)
7. [Base de datos](#base-de-datos)
8. [Autenticación y roles](#autenticación-y-roles)
9. [Endpoints](#endpoints)
10. [Formato de errores](#formato-de-errores)
11. [Pruebas con Postman](#pruebas-con-postman)
12. [Solución de problemas](#solución-de-problemas)

## Características

- API REST con respuestas en JSON.
- Registro e inicio de sesión de usuarios.
- Contraseñas cifradas con **bcrypt**.
- Autenticación con **JWT** (expira en 2 horas).
- Dos roles: `usuario` y `admin`.
- CRUD de tareas con los 6 endpoints: GET, GET por id, POST, PUT, PATCH y DELETE.
- Middleware que verifica el token antes de acceder a las tareas.
- Validación con **un mensaje de error por cada campo** inválido.
- Códigos de estado HTTP correctos: 200, 201, 204, 400, 401, 403, 404 y 500.
- CORS habilitado para que el front pueda consumir la API desde otro puerto.
- Consultas parametrizadas contra inyección SQL.

## Tecnologías

| Paquete | Uso |
|---|---|
| express | Servidor y rutas |
| mysql2 | Conexión a MySQL |
| bcrypt | Cifrado de contraseñas |
| jsonwebtoken | Creación y verificación de tokens |
| cors | Permitir peticiones desde el front |
| dotenv | Variables de entorno |
| nodemon | Reinicio automático en desarrollo |

## Requisitos

- [Node.js](https://nodejs.org) 18 o superior
- [MySQL](https://dev.mysql.com/downloads/) 8 o superior (o XAMPP / Laragon)
- [Postman](https://www.postman.com/) para probar los endpoints
- Git

## Instalación

```bash
# 1. Clonar el repositorio
git clone https://github.com/TU_USUARIO/proyecto-final-api.git
cd proyecto-final-api

# 2. Instalar dependencias
npm install

# 3. Crear la base de datos y las tablas
mysql -u root -p < database/schema.sql

# 4. Configurar las variables de entorno
cp .env.example .env
# Edita .env con tus datos (ver sección siguiente)

# 5. Iniciar el servidor en modo desarrollo
npm run dev
```

Si todo va bien, la terminal mostrará:

```
Conectado a MySQL
Servidor en http://localhost:3000
```

Scripts disponibles:

| Comando | Descripción |
|---|---|
| `npm run dev` | Inicia con nodemon (reinicia al guardar) |
| `npm start` | Inicia con node (producción) |

## Variables de entorno

Crea un archivo `.env` en la raíz a partir de `.env.example`. **Nunca lo subas a GitHub.**

| Variable | Descripción | Ejemplo |
|---|---|---|
| `PORT` | Puerto del servidor | `3000` |
| `DB_HOST` | Servidor de MySQL | `localhost` |
| `DB_USER` | Usuario de MySQL | `root` |
| `DB_PASSWORD` | Contraseña de MySQL | `tu_contraseña` |
| `DB_NAME` | Nombre de la base de datos | `proyecto_final` |
| `JWT_SECRET` | Clave para firmar los tokens (larga y difícil de adivinar) | `una_clave_larga_y_secreta` |

## Estructura del proyecto

```
proyecto-final-api/
├── src/
│   ├── config/
│   │   └── db.js                pool de conexiones a MySQL
│   ├── middlewares/
│   │   ├── auth.js              verificarToken y soloAdmin
│   │   └── validar.js           validación por campo de las tareas
│   ├── routes/
│   │   ├── auth.routes.js       registro, login y perfil
│   │   ├── tareas.routes.js     CRUD de tareas
│   │   └── usuarios.routes.js   gestión de usuarios (solo admin)
│   ├── app.js                   configuración de Express (CORS, JSON, rutas)
│   └── server.js                conexión a MySQL y arranque del servidor
├── database/
│   └── schema.sql               creación de la base de datos y las tablas
├── postman/
│   └── coleccion.json           colección de pruebas
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

## Base de datos

Base de datos: `proyecto_final`. Se crea con `database/schema.sql`.

**Tabla `usuarios`**

| Columna | Tipo | Notas |
|---|---|---|
| id | INT AUTO_INCREMENT | Clave primaria |
| nombre | VARCHAR(100) | Obligatorio |
| email | VARCHAR(150) | Único |
| password | VARCHAR(255) | Hash de bcrypt |
| rol | ENUM('usuario','admin') | Por defecto `usuario` |
| creado_en | TIMESTAMP | Automático |

**Tabla `tareas`**

| Columna | Tipo | Notas |
|---|---|---|
| id | INT AUTO_INCREMENT | Clave primaria |
| titulo | VARCHAR(150) | Obligatorio |
| descripcion | TEXT | Opcional |
| estado | ENUM('pendiente','en_progreso','completada') | Por defecto `pendiente` |
| usuario_id | INT | Clave foránea a `usuarios.id`, con `ON DELETE CASCADE` |
| creado_en | TIMESTAMP | Automático |

### Crear un administrador

El registro público siempre crea usuarios con rol `usuario`. Para promover a alguien a admin:

```sql
UPDATE usuarios SET rol = 'admin' WHERE email = 'correo@ejemplo.com';
```

El cambio se aplica cuando esa persona vuelva a iniciar sesión, porque el rol viaja dentro del token.

## Autenticación y roles

1. El usuario se registra (`POST /api/auth/register`).
2. Inicia sesión (`POST /api/auth/login`) y recibe un **token JWT**.
3. En cada petición protegida envía el token en el encabezado:

```
Authorization: Bearer <token>
```

### Permisos

| Acción | `usuario` | `admin` |
|---|---|---|
| Listar tareas | Solo las suyas | Todas |
| Ver una tarea | Solo si es suya | Cualquiera |
| Crear tarea | Sí | Sí |
| Editar / borrar tarea | Solo si es suya | Cualquiera |
| Listar usuarios / cambiar roles | No (403) | Sí |

## Endpoints

Base URL: `http://localhost:3000`

### Autenticación: `/api/auth`

| Método | Ruta | Token | Descripción | Respuestas |
|---|---|---|---|---|
| POST | `/api/auth/register` | No | Registrar usuario | 201, 400 |
| POST | `/api/auth/login` | No | Iniciar sesión, devuelve el token | 200, 400, 401 |
| GET | `/api/auth/perfil` | Sí | Datos del usuario autenticado | 200, 401, 404 |

**Registro:**

```json
POST /api/auth/register
{ "nombre": "Ana", "email": "ana@test.com", "password": "123456" }
```

**Login:**

```json
POST /api/auth/login
{ "email": "ana@test.com", "password": "123456" }
```

Respuesta:

```json
{
  "token": "eyJhbGciOi...",
  "usuario": { "id": 1, "nombre": "Ana", "email": "ana@test.com", "rol": "usuario" }
}
```

### Tareas: `/api/tareas` (todas requieren token)

| Método | Ruta | Descripción | Respuestas |
|---|---|---|---|
| GET | `/api/tareas` | Listar tareas (propias o todas si es admin) | 200, 401 |
| GET | `/api/tareas/:id` | Obtener una tarea | 200, 401, 403, 404 |
| POST | `/api/tareas` | Crear tarea | 201, 400, 401 |
| PUT | `/api/tareas/:id` | Reemplazar la tarea completa | 200, 400, 401, 403, 404 |
| PATCH | `/api/tareas/:id` | Modificar solo los campos enviados | 200, 400, 401, 403, 404 |
| DELETE | `/api/tareas/:id` | Eliminar tarea | 204, 401, 403, 404 |

**Cuerpo para crear o reemplazar (POST y PUT):**

```json
{
  "titulo": "Estudiar Express",
  "descripcion": "Repasar middlewares",
  "estado": "pendiente"
}
```

**Cuerpo para PATCH** (solo lo que quieras cambiar, mínimo un campo):

```json
{ "estado": "completada" }
```

Reglas de validación:

| Campo | Regla |
|---|---|
| `titulo` | Texto de 3 a 150 caracteres (obligatorio en POST y PUT) |
| `descripcion` | Texto, opcional |
| `estado` | `pendiente`, `en_progreso` o `completada` (obligatorio en POST y PUT) |

### Usuarios: `/api/usuarios` (solo admin)

| Método | Ruta | Descripción | Respuestas |
|---|---|---|---|
| GET | `/api/usuarios` | Listar usuarios | 200, 401, 403 |
| PATCH | `/api/usuarios/:id/rol` | Cambiar el rol de un usuario | 200, 400, 401, 403, 404 |

Cuerpo de `PATCH /api/usuarios/:id/rol`: `{ "rol": "admin" }`. Un admin no puede cambiar su propio rol.

## Formato de errores

**Errores de validación (400):** un mensaje por cada campo, con el nombre del campo como clave. El front los muestra debajo de cada input.

```json
{
  "errores": {
    "titulo": "El título debe tener entre 3 y 150 caracteres",
    "estado": "El estado debe ser: pendiente, en_progreso o completada"
  }
}
```

**Otros errores (401, 403, 404, 500):**

```json
{ "mensaje": "Token requerido" }
```

### Códigos de estado usados

| Código | Significado |
|---|---|
| 200 | OK |
| 201 | Recurso creado |
| 204 | Eliminado, sin contenido |
| 400 | Datos inválidos |
| 401 | No autenticado (sin token, token inválido/expirado o credenciales incorrectas) |
| 403 | Autenticado pero sin permiso |
| 404 | No encontrado |
| 500 | Error del servidor |

## Pruebas con Postman

1. Importa `postman/coleccion.json` en Postman.
2. Ejecuta **Registro** y luego **Login**; copia el `token` de la respuesta.
3. En las peticiones protegidas, ve a **Authorization → Bearer Token** y pega el token.
4. Casos recomendados:

| Petición | Resultado esperado |
|---|---|
| `GET /api/tareas` sin token | 401 |
| `POST /api/tareas` válido | 201 |
| `POST /api/tareas` con datos inválidos | 400 con un error por campo |
| `GET /api/tareas/9999` | 404 |
| `PUT` / `PATCH` válidos | 200 |
| `DELETE /api/tareas/:id` | 204 |
| Tarea de otro usuario con un token no admin | 403 |

## Solución de problemas

| Mensaje | Causa y solución |
|---|---|
| `Access denied for user` | `DB_USER` o `DB_PASSWORD` incorrectos en `.env` |
| `Unknown database` | No se ejecutó `database/schema.sql` |
| `ECONNREFUSED` | MySQL no está encendido |
| `caching_sha2_password ... RSA public key` | Usa `allowPublicKeyRetrieval: true` en `db.js` (solo para desarrollo local) |
| `app.listen is not a function` | Falta `module.exports = app;` al final de `src/app.js` |
| `argument handler must be a function` | Falta `module.exports = router;` en el archivo de rutas indicado |
| Funciona en Postman pero falla en el navegador | Revisa que `app.use(cors())` esté antes de las rutas |

## Documentación técnica

La guía de estudio con el funcionamiento detallado de cada parte (autenticación, middlewares, base de datos, flujo de una petición) se entrega como documento aparte.

## Autor

Proyecto final de Programación Web.