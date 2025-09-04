import React, { useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "../contexts/AuthContext";
import CardPopupContainer, { CardPopupRef } from "./CardPopupContainer";

interface Props {
  visible: boolean;
  onClose: () => void;
}

export default function ProfileSettings({ visible, onClose }: Props) {
  const { user, setUser, token, logout } = useAuth();
  const [isUpdating, setIsUpdating] = useState(false);
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [profileImage, setProfileImage] = useState<string | undefined>(
    user?.profileImage
  );

  const popupRef = useRef<CardPopupRef>(null);

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (!result.canceled) {
      setProfileImage(result.assets[0].uri);
    }
  };

  const handleUpdate = async () => {
    try {
      setIsUpdating(true);

      const formData = new FormData();
      formData.append("fullName", fullName);
      if (profileImage && !profileImage.startsWith("http")) {
        formData.append("profileImage", {
          uri: profileImage,
          type: "image/jpeg",
          name: "profile.jpg",
        } as any);
      }

      const response = await fetch(`http://10.116.115.34:5000/user/update`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (!response.ok) throw new Error("Update failed");

      const updatedUser = await response.json();

      if (updatedUser) {
        // @ts-ignore
        setUser(updatedUser.user);
      }

      popupRef.current?.close();
    } catch (err) {
      console.error("Update error:", err);
      Alert.alert("Error", "Failed to update profile. Try again.");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      "Log Out",
      "Are you sure you want to log out of your account?",
      [
        { text: "Cancel", style: "cancel" },
        { text: "Log Out", style: "destructive", onPress: logout },
      ]
    );
  };

  return (
    <CardPopupContainer
      ref={popupRef}
      visible={visible}
      onClose={onClose}
      height={450}
    >
      <View style={styles.container}>
        <View style={{ flex: 1 }}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={20} color="#ff3b30" />
            <Text style={{ color: "red" }}> logout</Text>
          </TouchableOpacity>

          <View style={styles.avatarSection}>
            <TouchableOpacity
              style={styles.avatarContainer}
              onPress={pickImage}
            >
              {profileImage ? (
                <Image source={{ uri: profileImage }} style={styles.avatar} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarText}>
                    {user?.fullName?.charAt(0).toUpperCase() || "U"}
                  </Text>
                </View>
              )}
              <View style={styles.cameraIcon}>
                <Ionicons name="camera" size={14} color="#fff" />
              </View>
            </TouchableOpacity>
            {user?.profileImage === "" ? (
              <Text style={styles.changePhotoTextWarn}>
                Profile incomplete. Add a photo.
              </Text>
            ) : (
              <Text style={styles.changePhotoText}>Change Photo</Text>
            )}
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Full Name</Text>
            <TextInput
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Enter your full name"
              placeholderTextColor="#9CA3AF"
            />
          </View>
        </View>

        <TouchableOpacity
          style={[styles.updateButton, isUpdating && { opacity: 0.6 }]}
          onPress={handleUpdate}
          disabled={isUpdating}
        >
          <Text style={styles.updateText}>
            {isUpdating ? "Updating..." : "Update Profile"}
          </Text>
        </TouchableOpacity>
      </View>
    </CardPopupContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  logoutButton: {
    position: "absolute",
    flexDirection: "row",
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#fef2f2",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarSection: {
    alignItems: "center",
    marginTop: 30,
    marginBottom: 38,
  },
  avatarContainer: { position: "relative", marginBottom: 8 },
  avatar: { width: 140, height: 140, borderRadius: 70 },
  avatarPlaceholder: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "#6366f1",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: { fontSize: 36, fontWeight: "600", color: "#fff" },
  cameraIcon: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 35,
    height: 35,
    borderRadius: 29,
    backgroundColor: "#374151",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
  changePhotoTextWarn: { fontSize: 14, color: "#ff0000ff", fontWeight: "500" },
  changePhotoText: { fontSize: 14, color: "#6366f1", fontWeight: "500" },
  inputContainer: { marginBottom: 20 },
  inputLabel: {
    fontSize: 14,
    fontWeight: "500",
    color: "#374151",
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: "#1f2937",
    backgroundColor: "#f9fafb",
  },
  updateButton: {
    backgroundColor: "#6366f1",
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: "center",
  },
  updateText: { color: "#fff", fontSize: 16, fontWeight: "600" },
});
