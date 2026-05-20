import { Router } from "express";
import { upload } from "../middleware/upload.js";
import { uploadFile, isValidFolder } from "../storage/b2.js";
import { ContenidoRepository } from "../repositories/contenido.repository.js";

const router = Router();

router.post("/upload/:folder", upload.single("file"), async (req, res) => {
  const { user } = req.session;
  if (!user) return res.status(403).json({ error: "No autenticado" });
  if (user.role !== "admin") return res.status(403).json({ error: "Solo admins pueden subir contenido" });

  const { folder } = req.params;
  if (!isValidFolder(folder)) return res.status(400).json({ error: "Carpeta no válida" });
  if (!req.file) return res.status(400).json({ error: "No se envió ningún archivo" });

  try {
    const fileKey = await uploadFile(req.file.buffer, folder, req.file.originalname, req.file.mimetype);
    const nombre = req.body.nombre || req.file.originalname;
    const doc = await ContenidoRepository.create({
      nombre,
      fileKey,
      carpeta: folder,
      adminId: user.id,
      adminNombre: user.nombre ?? "",
    });
    res.json({ message: "Archivo subido", fileKey, contenido: doc });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
