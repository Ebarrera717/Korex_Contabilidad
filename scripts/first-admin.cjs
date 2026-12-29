// Herramienta local para el operador de una instalación vacía. Nunca se ejecuta desde el login.
const { hash } = require('bcryptjs');

async function provision({ provider, connection, email, password }) {
  if (!connection || !['postgresql', 'sqlserver'].includes(provider)) throw Error('Falta el motor o la conexión.');
  email = email?.trim().toLowerCase();
  if (!email || email.length > 150 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw Error('Correo inválido.');
  if (!password || password.trim() !== password || password.length < 12 || Buffer.byteLength(password) > 72)
    throw Error('Use entre 12 caracteres y 72 bytes, sin espacios al inicio ni al final.');
  const digest = await hash(password, 12);
  if (provider === 'postgresql') {
    const client = new (require('pg').Client)({ connectionString: connection });
    await client.connect();
    try {
      await client.query('BEGIN');
      await client.query('LOCK TABLE "User" IN SHARE ROW EXCLUSIVE MODE');
      const result = await client.query(
        `
        INSERT INTO "User" (name,email,"passwordHash","roleId")
        SELECT 'Administrador', $1, $2, id FROM "Role"
        WHERE name='SUPERADMINISTRADOR' AND "isActive" AND NOT EXISTS (SELECT 1 FROM "User")
      `,
        [email, digest],
      );
      await client.query('COMMIT');
      return result.rowCount === 1;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      await client.end();
    }
  }
  const sql = require('mssql');
  const pool = await new sql.ConnectionPool(connection).connect();
  try {
    const result = await pool.request().input('email', email).input('digest', digest).query(`
      INSERT INTO dbo.[User] ([name],email,passwordHash,roleId)
      SELECT N'Administrador', @email, @digest, id FROM dbo.[Role]
      WHERE [name]='SUPERADMINISTRADOR' AND isActive=1
        AND NOT EXISTS (SELECT 1 FROM dbo.[User] WITH (UPDLOCK,HOLDLOCK))
    `);
    return result.rowsAffected[0] === 1;
  } finally {
    await pool.close();
  }
}

module.exports = { provision };
if (require.main === module) {
  const {
    FIRST_ADMIN_PROVIDER: provider,
    FIRST_ADMIN_CONNECTION: connection,
    FIRST_ADMIN_EMAIL: email,
    FIRST_ADMIN_PASSWORD: password,
  } = process.env;
  provision({ provider, connection, email, password })
    .then((created) => {
      if (!created) throw Error('Ya existen usuarios o falta el rol inicial activo.');
      console.log('Primera cuenta creada.');
    })
    .catch(() => {
      console.error(
        'No se creó la cuenta. Verifique la conexión, el rol, los requisitos de la contraseña y que la tabla de usuarios esté vacía.',
      );
      process.exitCode = 1;
    });
}
