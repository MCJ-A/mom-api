// index.js (en mom-api)

// 1. CARGAMOS LAS VARIABLES DE ENTORNO (DE .env)
// ¡Esto debe estar EN LA PRIMERA LÍNEA!
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose'); // ¡Importamos Mongoose!

const app = express();
const PORT = 4000;

app.use(cors());
app.use(express.json());

// 2. CONECTARNOS A MONGODB ATLAS
// Usamos la variable que definimos en nuestro archivo .env
mongoose.connect(process.env.DATABASE_URL)
  .then(() => console.log('Conectado a MongoDB Atlas!'))
  .catch((err) => console.error('Error al conectar a MongoDB:', err));

// 3. DEFINIR EL "ESQUEMA" DE DATOS
// Esto es como nuestra interfaz de TypeScript, pero para la base de datos.
// Le dice a Mongoose qué forma deben tener nuestros datos.
const ticketSchema = new mongoose.Schema({
  id: { type: String, required: true }, // Seguiremos usando nuestros IDs 'T-xxxx'
  machineId: { type: String, required: true },
  description: { type: String, required: true },
  reportedBy: { type: String, required: true },
  createdAt: { type: String, required: true },
  status: { type: String, required: true },
  priority: { type: String, required: true },
});

// 4. CREAR EL "MODELO"
// El modelo es el "traductor" que nos permite hablar con una "colección"
// (que es como una "tabla") en la base de datos usando nuestro esquema.
// Usaremos el modelo 'Ticket' para todas nuestras operaciones CRUD.
const Ticket = mongoose.model('Ticket', ticketSchema);


// 5. ¡ELIMINADO!
// Ya no necesitamos el array 'let tickets = [...]'.
// ¡Nuestros datos ahora viven en la base de datos!

// Función helper (sin cambios)
const getNextStatus = (currentStatus) => {
  if (currentStatus === 'Pendiente') return 'En Progreso';
  if (currentStatus === 'En Progreso') return 'Completado';
  return 'Completado';
};

// --- RUTAS DE API (AHORA CON 'async/await' Y MONGOOSE) ---

// GET /api/tickets (Refactorizado)
// Ahora es 'async' porque las llamadas a la BD toman tiempo.
app.get('/api/tickets', async (req, res) => {
  try {
    // Ticket.find() significa "busca TODOS los documentos en la colección Ticket"
    const tickets = await Ticket.find();
    res.json(tickets);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/tickets (Refactorizado)
app.post('/api/tickets', async (req, res) => {
  const { machineId, description, priority } = req.body;

  if (!machineId || !description || !priority) {
    return res.status(400).json({ message: 'Faltan datos' });
  }

  // Creamos un nuevo "documento" usando nuestro modelo Mongoose
  const newTicket = new Ticket({
    id: `T-${String(Date.now()).slice(-4)}`,
    machineId: machineId,
    description: description,
    priority: priority,
    reportedBy: 'Operario (Mongoose)',
    createdAt: new Date().toISOString(),
    status: 'Pendiente'
  });

  try {
    // newTicket.save() guarda el documento en la base de datos de Atlas
    const savedTicket = await newTicket.save();
    res.status(201).json(savedTicket);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// PATCH /api/tickets/:id (Refactorizado)
app.patch('/api/tickets/:id', async (req, res) => {
  try {
    // Ticket.findOne() es más seguro que .find() cuando esperamos un ID único de string
    const ticket = await Ticket.findOne({ id: req.params.id });

    if (!ticket) {
      return res.status(404).json({ message: 'Ticket no encontrado' });
    }

    // Actualizamos el estado
    ticket.status = getNextStatus(ticket.status);
    // Guardamos el documento actualizado
    const updatedTicket = await ticket.save();
    res.status(200).json(updatedTicket);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/tickets/:id (Refactorizado)
app.delete('/api/tickets/:id', async (req, res) => {
  try {
    const deletedTicket = await Ticket.findOneAndDelete({ id: req.params.id });

    if (!deletedTicket) {
      return res.status(404).json({ message: 'Ticket no encontrado' });
    }
    
    res.status(200).json(deletedTicket);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});


// --- ENCENDER EL SERVIDOR ---
app.listen(PORT, () => {
  console.log(`Servidor de MOM-API corriendo en http://localhost:${PORT}`);
});