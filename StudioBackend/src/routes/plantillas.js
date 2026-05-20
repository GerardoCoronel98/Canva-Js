import { Router } from "express";
import { PlantillasRepository } from "../repositories/plantillas.repository.js";

const router = Router();

router.post("/", async (req, res) => {
  const { user } = req.session;
  if (!user) return res.status(403).json({ error: "No autenticado" });
  if (user.role !== "admin") return res.status(403).json({ error: "Solo admins pueden publicar" });

  const { titulo, categoria, fileKey, canvasjson, canvasWidth, canvasHeight } = req.body;
  if (!fileKey || !canvasjson || !categoria)
    return res.status(400).json({ error: "Faltan campos requeridos" });

  try {
    const plantilla = await PlantillasRepository.create({
      titulo: titulo || fileKey.split("/").pop(),
      categoria,
      fileKey,
      canvasjson,
      canvasWidth: canvasWidth || null,
      canvasHeight: canvasHeight || null,
      adminId: user.id,
      adminNombre: user.nombre ?? "",
    });
    res.json(plantilla);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/mias", async (req, res) => {
  const { user } = req.session;
  if (!user) return res.status(403).json({ error: "No autenticado" });
  try {
    const plantillas = await PlantillasRepository.findByAdmin(user.id);
    res.json(plantillas);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.put("/:id", async (req, res) => {
  const { user } = req.session;
  if (!user) return res.status(403).json({ error: "No autenticado" });
  if (user.role !== "admin") return res.status(403).json({ error: "Solo admins" });
  const { titulo, categoria, canvasjson, canvasWidth, canvasHeight } = req.body;
  try {
    const updated = await PlantillasRepository.update(req.params.id, {
      titulo, categoria, canvasjson, canvasWidth, canvasHeight,
    });
    res.json(updated);
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
});

router.delete("/", async (req, res) => {
  const { user } = req.session;
  if (!user) return res.status(403).json({ error: "No autenticado" });
  if (user.role !== "admin") return res.status(403).json({ error: "Solo admins" });
  const { ids } = req.body;
  if (!Array.isArray(ids) || ids.length === 0)
    return res.status(400).json({ error: "IDs requeridos" });
  try {
    const deleted = await PlantillasRepository.deleteMany(ids);
    res.json({ deleted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get("/", async (req, res) => {
  const { user } = req.session;
  if (!user) return res.status(403).json({ error: "No autenticado" });
  try {
    const plantillas = await PlantillasRepository.findByCategoria(req.query.categoria);
    res.json(plantillas);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
