import express from "express";
import cookieParser from "cookie-parser";
import { sessionMiddleware } from "./middleware/session.js";
import authRoutes from "./routes/auth.js";
import adminRoutes from "./routes/admin.js";
import contentRoutes from "./routes/content.js";
import labRoutes from "./routes/lab.js";
import plantillasRoutes from "./routes/plantillas.js";
import webhookRoutes from "./routes/webhook.js";

const app = express();

app.use(express.json());
app.use(cookieParser());
app.use(sessionMiddleware);

app.use("/", authRoutes);
app.use("/admin", adminRoutes);
app.use("/content", contentRoutes);
app.use("/lab", labRoutes);
app.use("/plantillas", plantillasRoutes);
app.use("/", webhookRoutes);

export default app;
