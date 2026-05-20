import { MongoClient, ObjectId } from "mongodb";
import "dotenv/config";

const client = new MongoClient(process.env.MONGO_URI);
const db = client.db("Studio");
const Contenido = db.collection("Contenido");

export class ContenidoRepository {
  static async create({ nombre, fileKey, carpeta, adminId, adminNombre }) {
    const doc = {
      nombre,
      fileKey,
      carpeta,
      adminId: new ObjectId(adminId),
      adminNombre: adminNombre ?? "",
      creadoEn: new Date(),
    };
    const result = await Contenido.insertOne(doc);
    return { ...doc, _id: result.insertedId };
  }

  static async findByCarpeta(carpeta) {
    const query = carpeta ? { carpeta } : {};
    return Contenido.find(query).sort({ creadoEn: -1 }).toArray();
  }
}
