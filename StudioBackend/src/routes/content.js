import { Router } from "express";
import { requireActiveSubscription } from "../middleware/subscription.js";
import { upload } from "../middleware/upload.js";
import { listFiles, getFileUrl, uploadFile, isValidFolder, getFileMetadata, updateFileMetadata } from "../storage/b2.js";

const router = Router();

const normalizeKey = (key) => (Array.isArray(key) ? key.join("/") : key);

router.get("/:folder", requireActiveSubscription, async (req, res) => {
  const { folder } = req.params;
  if (!isValidFolder(folder)) return res.status(400).json({ error: "Carpeta no válida" });
  try {
    const files = await listFiles(folder);
    res.json(files);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/url/{*key}", requireActiveSubscription, async (req, res) => {
  try {
    const url = await getFileUrl(normalizeKey(req.params.key));
    res.json({ url });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/download/{*key}", requireActiveSubscription, async (req, res) => {
  try {
    const url = await getFileUrl(normalizeKey(req.params.key));
    res.redirect(url);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.post("/upload/:folder", requireActiveSubscription, upload.single("file"), async (req, res) => {
  const { folder } = req.params;
  if (!isValidFolder(folder)) return res.status(400).json({ error: "Carpeta no válida" });
  if (!req.file) return res.status(400).json({ error: "No se envió ningún archivo" });
  try {
    const metadata = {};
    if (req.body.categoria) metadata.categoria = req.body.categoria;
    if (req.body.autor) metadata.autor = req.body.autor;
    if (req.body.descripcion) metadata.descripcion = req.body.descripcion;
    const key = await uploadFile(req.file.buffer, folder, req.file.originalname, req.file.mimetype, metadata);
    res.json({ message: "Archivo subido exitosamente", key });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get("/metadata/{*key}", requireActiveSubscription, async (req, res) => {
  try {
    const key = normalizeKey(req.params.key);
    const data = await getFileMetadata(key);
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.patch("/metadata/{*key}", requireActiveSubscription, async (req, res) => {
  try {
    const key = normalizeKey(req.params.key);
    await updateFileMetadata(key, req.body);
    res.json({ message: "Metadatos actualizados" });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
