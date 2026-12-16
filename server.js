import express from "express";
import path from "path";
import { fileURLToPath } from "url";
const app=express();
const __dirname=path.dirname(fileURLToPath(import.meta.url));
app.use(express.json({limit:"100kb"}));
app.use(express.static(path.join(__dirname,"public")));
app.get("/api/health",(_req,res)=>res.json({ok:true,app:"LOKA",network:"mainnet"}));
// Payment endpoints intentionally remain disabled until official Pi API verification is implemented.
app.post("/api/pi/approve",(_req,res)=>res.status(501).json({error:"Pi Mainnet payments are not enabled. Configure secure server-side approval using current official Pi Platform documentation."}));
app.post("/api/pi/complete",(_req,res)=>res.status(501).json({error:"Pi Mainnet payments are not enabled. Configure secure server-side completion and verification using current official Pi Platform documentation."}));
app.listen(process.env.PORT||3000,()=>console.log("LOKA Mainnet server started"));
