import mongoose from "mongoose";

const userSchema = mongoose.Schema({
  profileImage: { type: String, default: "" },
  fullName: { type: String, required: true },
  email: { type: String, required: true },
  password: { type: String, required: true },
});

export const User = mongoose.model("User", userSchema);
