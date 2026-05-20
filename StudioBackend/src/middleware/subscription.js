export function requireActiveSubscription(req, res, next) {
  const { user } = req.session;
  if (!user) return res.status(403).json({ error: "Acceso denegado" });
  next();
}
