import { Router } from "express";
import jwt from "jsonwebtoken";
import { UserRepository } from "../repositories/user.repository.js";

const router = Router();

router.post("/login", async (req, res) => {
  const { correo, contrasena } = req.body;
  try {
    const user = await UserRepository.login({ correo, contrasena });
    const token = jwt.sign(
      { id: user._id, correo: user.correo, role: user.role ?? "general", nombre: user.nombre ?? "" },
      process.env.SECRET_JWT_KEY,
      { expiresIn: "1h" }
    );
    res
      .cookie("access_token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 1000 * 60 * 60,
      })
      .send({ user, token });
  } catch (error) {
    res.status(401).send(error.message);
  }
});

router.post("/register", async (req, res) => {
  const { correo, nombre, FuerzaVentas, puesto, pais, ciudad, contrasena } = req.body;
  try {
    const id = await UserRepository.create({ correo, nombre, FuerzaVentas, puesto, pais, ciudad, contrasena });
    const token = jwt.sign(
      { id, correo, nombre, role: "general" },
      process.env.SECRET_JWT_KEY,
      { expiresIn: "1h" }
    );
    res
      .cookie("access_token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 1000 * 60 * 60,
      })
      .send({ id });
  } catch (error) {
    res.status(400).send(error.message);
  }
});

router.post("/logout", (req, res) => {
  res.clearCookie("access_token").json({ message: "Sesión cerrada exitosamente" });
});

export default router;
