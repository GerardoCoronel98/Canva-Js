import { Router } from "express";
import { UserRepository } from "../repositories/user.repository.js";

const router = Router();

router.patch("/set-role", async (req, res) => {
  const { user } = req.session;
  if (!user) return res.status(403).json({ error: "No autenticado" });
  if (user.role !== "admin") return res.status(403).json({ error: "Solo admins pueden cambiar roles" });

  const { correo, role } = req.body;
  if (!["general", "admin"].includes(role))
    return res.status(400).json({ error: "Rol inválido. Usa 'general' o 'admin'" });

  try {
    const updated = await UserRepository.updateRole(correo, role);
    res.json({ message: `Rol actualizado a '${role}'`, user: updated });
  } catch (error) {
    res.status(404).json({ error: error.message });
  }
});

export default router;
