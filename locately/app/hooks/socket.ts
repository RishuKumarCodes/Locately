import { io } from "socket.io-client";

const SOCKET_URL = "http://10.116.115.34:5000";

export const socket = io(SOCKET_URL, {
  transports: ["websocket"],
});
