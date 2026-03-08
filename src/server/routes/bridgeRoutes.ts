import { Hono } from "hono";
import { bridgeStatus, bridgePhoto } from "../api/bridge";

export const bridgeApp = new Hono();

bridgeApp.get("/status", bridgeStatus);
bridgeApp.get("/photo", bridgePhoto);
