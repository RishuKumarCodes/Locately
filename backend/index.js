import dotenv from "dotenv";
dotenv.config();
import { connectDB } from "./db/db.js";
import express from "express";
import cors from "cors";
import { Server } from "socket.io";
import http from "http";

import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*" },
});

let userLocations = {};

io.on("connection", (socket) => {
  // console.log("user connected", socket.id);

  socket.on("shareLocation", (data) => {
    userLocations[socket.id] = {
      socketId: socket.id,
      userId: data.userId ?? null,
      fullName: data.fullName ?? "",
      profileImage: data.profileImage ?? "",
      latitude: data.latitude,
      longitude: data.longitude,
      updatedAt: Date.now(),
    };
    io.emit("userLocations", Object.values(userLocations));
    // console.log("user started sharing");
  });

  socket.on("stopSharing", () => {
    delete userLocations[socket.id];
    io.emit("userLocations", Object.values(userLocations));
    // console.log("user stopped sharing", socket.id);
  });

  socket.on("disconnect", () => {
    delete userLocations[socket.id];
    io.emit("userLocations", Object.values(userLocations));
    console.log("user disconnected", socket.id);
  });
});

const PORT = process.env.PORT || 5000;

connectDB();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("Hello from backend!");
});

app.use("/auth", authRoutes);
app.use("/user", userRoutes);

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
