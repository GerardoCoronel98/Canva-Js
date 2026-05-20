import { MongoClient, ObjectId } from "mongodb";
import "dotenv/config";

const client = new MongoClient(process.env.MONGO_URI);
const db = client.db("Studio");
const Plantillas = db.collection("Plantillas");

export class PlantillasRepository {
  static async create({ titulo, categoria, fileKey, canvasjson, canvasWidth, canvasHeight, adminId, adminNombre }) {
    const doc = {
      titulo,
      categoria,
      fileKey,
      canvasjson,
      canvasWidth: canvasWidth || null,
      canvasHeight: canvasHeight || null,
      adminId: new ObjectId(adminId),
      adminNombre,
      publicado: true,
      creadoEn: new Date(),
      actualizadoEn: new Date(),
    };
    const result = await Plantillas.insertOne(doc);
    return { ...doc, _id: result.insertedId };
  }

  static async findByCategoria(categoria) {
    const query = { publicado: true, ...(categoria ? { categoria } : {}) };
    return Plantillas.find(query).sort({ creadoEn: -1 }).toArray();
  }

  static async findById(id) {
    return Plantillas.findOne({ _id: new ObjectId(id) });
  }

  static async findByAdmin(adminId) {
    return Plantillas.find({ adminId: new ObjectId(adminId) })
      .sort({ actualizadoEn: -1 })
      .toArray();
  }

  static async update(id, { titulo, categoria, canvasjson, canvasWidth, canvasHeight }) {
    const set = { actualizadoEn: new Date() };
    if (titulo !== undefined) set.titulo = titulo;
    if (categoria !== undefined) set.categoria = categoria;
    if (canvasjson !== undefined) set.canvasjson = canvasjson;
    if (canvasWidth !== undefined) set.canvasWidth = canvasWidth;
    if (canvasHeight !== undefined) set.canvasHeight = canvasHeight;

    const result = await Plantillas.findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: set },
      { returnDocument: "after" }
    );
    if (!result) throw new Error("Plantilla no encontrada");
    return result;
  }

  static async deleteMany(ids) {
    const objectIds = ids.map((id) => new ObjectId(id));
    const result = await Plantillas.deleteMany({ _id: { $in: objectIds } });
    return result.deletedCount;
  }
}
