import { User } from "../models/userModel.js";

export const getMe = async (req, res) => {
  res.json(req.user); // already attached by middleware, password excluded
};

export const updateProfile = async (req, res) => {
  try {
    const { fullName } = req.body;

    if (fullName) req.user.fullName = fullName;

    if (req.file) {
      req.user.profileImage = req.file.path;
      console.log("the profile image url",req.user.profileImage);
    }

    const updatedUser = await req.user.save();

    res.json({
      message: "Profile updated successfully",
      user: {
        _id: updatedUser._id,
        email: updatedUser.email,
        fullName: updatedUser.fullName,
        profileImage: updatedUser.profileImage,
      },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error });
  }
};
