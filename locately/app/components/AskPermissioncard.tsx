import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import React from "react";
import { SimpleLineIcons } from "@expo/vector-icons";

interface AskPermissionCardProps {
  getGPSPermission: () => void;
}

const AskPermissioncard: React.FC<AskPermissionCardProps> = ({
  getGPSPermission,
}) => {
  return (
    <View style={styles.centered}>
      <SimpleLineIcons name="location-pin" size={150} color="#f3f3ffff" />
      <Text style={styles.permissionText}>Location permission is required</Text>
      <TouchableOpacity style={styles.permissionBtn} onPress={getGPSPermission}>
        <Text style={styles.permissionBtnText}>Grant Permission</Text>
      </TouchableOpacity>
    </View>
  );
};

export default AskPermissioncard;

const styles = StyleSheet.create({
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
  permissionText: {
    fontSize: 16,
    marginBottom: 30,
    marginTop: 10,
    color: "#333",
  },
  permissionBtn: {
    position: "absolute",
    bottom: 50,
    paddingVertical: 50,
    width: "88%",
    alignItems: "center",
    borderRadius: 45,
    backgroundColor: "#C7B3FB",
  },
  permissionBtnText: { color: "#4E3C7A", fontSize: 20 },
});
