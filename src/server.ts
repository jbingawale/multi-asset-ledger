import express, { Request, Response } from "express";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

app.get("/", (req: Request, res: Response) => {
  res.send("Hello World! " + req.method);
});

app.listen(Number(port), () => {
  console.log(`Server listening on port ${port}`);
});
