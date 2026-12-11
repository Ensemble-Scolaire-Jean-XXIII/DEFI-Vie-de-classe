import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { pool } from "../config/db";

export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    // Algorithme verrouillé : pas de confusion « alg » (none, RS↔HS).
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string, {
      algorithms: ["HS256"],
    });
    (req as any).user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ error: "Invalid token" });
  }
};

export const requireRole = (roles: string[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const user = (req as any).user;
    if (!user || typeof user.id !== "string") {
      return res.status(401).json({ error: "Unauthorized" });
    }
    try {
      // Le rôle est relu en base : un token signé avant une rétrogradation
      // ne conserve pas ses anciens privilèges.
      const [rows]: any = await pool.query(
        "SELECT role FROM users WHERE id = ?",
        [user.id],
      );
      const current = rows[0] as { role: string } | undefined;
      if (!current || !roles.includes(current.role)) {
        return res.status(403).json({ error: "Forbidden" });
      }
      (req as any).user = { ...user, role: current.role };
      next();
    } catch {
      return res.status(500).json({ error: "Internal Server Error" });
    }
  };
};
