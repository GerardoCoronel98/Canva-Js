import { MongoClient, ObjectId } from "mongodb";
import bcrypt from "bcrypt";
import "dotenv/config";

const client = new MongoClient(process.env.MONGO_URI);
const db = client.db("Studio");
const Users = db.collection("Users");

const saltRounds = parseInt(process.env.SALT_ROUNDS);

export class UserRepository {
  static async connect() {
    await client.connect();
  }

  static async create({ correo, nombre, FuerzaVentas, puesto, pais, ciudad, contrasena }) {
    Validation.correo(correo);
    Validation.contrasena(contrasena);
    Validation.nombre(nombre);

    const existing = await Users.findOne({ correo });
    if (existing) throw new Error("Este usuario ya existe");

    const hashedPassword = await bcrypt.hash(contrasena, saltRounds);

    const result = await Users.insertOne({
      correo,
      nombre,
      FuerzaVentas,
      puesto,
      pais,
      ciudad,
      contrasena: hashedPassword,
      role: "general",
      customerId: null,
      subscriptionId: null,
      subscription: null,
      subscriptionStatus: null,
      subscriptionCurrentPeriodEnd: null,
    });

    return result.insertedId;
  }

  static async login({ correo, contrasena }) {
    Validation.correo(correo);
    Validation.contrasena(contrasena);

    const user = await Users.findOne({ correo });
    if (!user) throw new Error("Usuario no encontrado");

    const isValid = await bcrypt.compare(contrasena, user.contrasena);
    if (!isValid) throw new Error("Contraseña incorrecta");

    const { contrasena: _, ...publicUser } = user;
    return publicUser;
  }

  static async findById(userId) {
    const user = await Users.findOne({ _id: new ObjectId(userId) });
    if (!user) throw new Error("Usuario no encontrado");

    const { contrasena: _, ...publicUser } = user;
    return publicUser;
  }

  static async updateRole(correo, role) {
    const result = await Users.findOneAndUpdate(
      { correo },
      { $set: { role } },
      { returnDocument: "after" }
    );
    if (!result) throw new Error("Usuario no encontrado");
    const { contrasena: _, ...publicUser } = result;
    return publicUser;
  }

  static async updateSubscriptionByEmail({
    correo,
    customerId,
    subscriptionId,
    subscription,
    subscriptionStatus,
    subscriptionCurrentPeriodEnd,
  }) {
    const result = await Users.updateOne(
      { correo },
      {
        $set: {
          customerId,
          subscriptionId,
          subscription,
          subscriptionStatus,
          subscriptionCurrentPeriodEnd,
        },
      }
    );
    if (result.matchedCount === 0) throw new Error("No se encontró usuario con este correo");
  }
}

class Validation {
  static correo(correo) {
    if (typeof correo !== "string") throw new Error("El correo debe ser valido");
    if (correo.length < 3) throw new Error("El correo debe ser mas de 3 digitos, con un @ y un dominio");
  }
  static contrasena(contrasena) {
    if (typeof contrasena !== "string") throw new Error("La contraseña debe ser valida");
    if (contrasena.length < 6) throw new Error("Password must be at least 6 characters long");
  }
  static nombre(nombre) {
    if (typeof nombre !== "string") throw new Error("El nombre debe ser valido");
    if (nombre.length < 3) throw new Error("El nombre debe contener al menos 3 caracteres");
  }
}
