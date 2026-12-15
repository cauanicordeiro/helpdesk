import "express-async-errors";
import express from "express";
import cors from "cors";
import { env } from "./env";
import { routes } from "./routes";
import { errorHandler } from "./middlewares/errorHandler";
import { uploadsDir } from "./middlewares/upload";

export const app = express();

app.use(cors({ origin: env.FRONTEND_URL }));
app.use(express.json());
app.use("/uploads", express.static(uploadsDir));
app.use(routes);
app.use(errorHandler);
