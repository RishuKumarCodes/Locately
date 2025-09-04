import React, { useEffect, useRef, useState } from "react";
import { View, StyleSheet, TouchableOpacity, Text, Image } from "react-native";
import { AntDesign, Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { MapType } from "react-native-maps";
import MapComponent, { MapHandle } from "../components/MapComponent";
import {
  checkLocationPermission,
  requestLocationPermission,
} from "../utils/locationPermission";
import AskPermissioncard from "../components/AskPermissioncard";
import ProfileSettings from "../components/ProfileSettings";
import LocationSharing from "../components/LocationSharing";
import { socket } from "../hooks/socket";
import { useAuth } from "../contexts/AuthContext";
import LocationSharingBtn from "../components/LocationSharingBtn";

export default function HomeScreen() {
  const [profileSettingVisible, setProfileSettingVisible] = useState(false);
  const [locationSharingVisible, setLocationSharingVisible] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [mapType, setMapType] = useState<MapType>("standard");
  const [location, setLocation] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const { user } = useAuth();

  const [users, setUsers] = useState<
    {
      socketId: string;
      userId?: string | null;
      latitude: number;
      longitude: number;
      fullName?: string;
      profileImage?: string;
    }[]
  >([]);

  const [isSharing, setIsSharing] = useState(false);
  const [endTime, setEndTime] = useState<Date | null>(null);

  const mapRef = useRef<MapHandle | null>(null);
  const watchRef = useRef<Location.LocationSubscription | null>(null);

  useEffect(() => {
    let subscriber: Location.LocationSubscription | null = null;

    (async () => {
      const granted = await checkLocationPermission();
      setHasPermission(granted);

      if (granted) {
        // get current position
        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Highest,
        });
        setLocation({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });

        // start live updates
        subscriber = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.Highest,
            timeInterval: 2000, // update every 2 seconds
            distanceInterval: 1, // update every 1 meter
          },
          (loc) => {
            const newLocation = {
              latitude: loc.coords.latitude,
              longitude: loc.coords.longitude,
            };
            setLocation(newLocation);
            if (isSharing) {
              socket.emit("shareLocation", {
                ...newLocation,
                userId: user?.id ?? null,
                fullName: user?.fullName ?? "User",
                profileImage: user?.profileImage ?? "",
              });
            }
          }
        );
      }
    })();

    return () => subscriber?.remove();
  }, [isSharing]);

  // for updating user data
  useEffect(() => {
    socket.on("userLocations", (data: any[]) => {
      setUsers(data);
    });
    return () => {
      socket.off("userLocations");
    };
  }, []);

  // to stop location sharing
  useEffect(() => {
    if (!isSharing) {
      watchRef.current?.remove();
      watchRef.current = null;
      socket.emit("stopSharing");
    }
  }, [isSharing]);

  async function getGPSPermission() {
    const granted = await requestLocationPermission();
    setHasPermission(granted);
    if (granted) {
      const loc = await Location.getCurrentPositionAsync({});
      setLocation({
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude,
      });

      watchRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 2000,
          distanceInterval: 2,
        },
        (loc) => {
          const newLocation = {
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
          };
          setLocation(newLocation);
          if (isSharing) {
            socket.emit("shareLocation", {
              ...newLocation,
              userId: user?.id ?? null,
              fullName: user?.fullName ?? "User",
              profileImage: user?.profileImage ?? "",
            });
          }
        }
      );
    }
  }

  const toggleMapType = () =>
    setMapType((prev) => (prev === "standard" ? "satellite" : "standard"));

  const goToMyLocation = () => {
    mapRef.current?.centerToLocation();
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.locately}>Locately</Text>
        <TouchableOpacity
          style={styles.headerBtn}
          onPress={() => setProfileSettingVisible(true)}
        >
          <AntDesign name="user" size={24} color="black" />
          {!user?.profileImage && <View style={styles.indicator}></View>}
        </TouchableOpacity>
      </View>

      {hasPermission ? (
        <MapComponent
          ref={mapRef}
          location={location}
          mapType={mapType === "satellite" ? "satellite" : "standard"}
          users={users}
        />
      ) : (
        <AskPermissioncard getGPSPermission={getGPSPermission} />
      )}

      {hasPermission && (
        <View style={styles.bottomControls}>
          <TouchableOpacity style={styles.btn} onPress={toggleMapType}>
            <View style={{ transform: [{ scaleY: 0.7 }] }}>
              <Ionicons
                name="copy-outline"
                size={27}
                color="black"
                style={{ transform: [{ rotate: "-135deg" }] }}
              />
            </View>
          </TouchableOpacity>

          <LocationSharingBtn
            onClick={() => setLocationSharingVisible(true)}
            isSharing={isSharing}
            endTime={endTime}
          />
          <TouchableOpacity style={styles.btn} onPress={goToMyLocation}>
            <Ionicons name="locate-outline" size={24} color="black" />
          </TouchableOpacity>
        </View>
      )}

      <ProfileSettings
        visible={profileSettingVisible}
        onClose={() => setProfileSettingVisible(false)}
      />
      <LocationSharing
        visible={locationSharingVisible}
        endTime={endTime}
        setEndTime={setEndTime}
        isSharing={isSharing}
        setIsSharing={setIsSharing}
        onClose={() => setLocationSharingVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  header: {
    position: "absolute",
    marginTop: 45,
    zIndex: 20,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 15,
  },
  locately: {
    alignItems: "center",
    justifyContent: "center",
    fontSize: 19,
    padding: 7,
    paddingHorizontal: 17,
    borderRadius: 35,
    backgroundColor: "#ffffffd9",
  },
  headerBtn: {
    alignItems: "center",
    justifyContent: "center",
    height: 43,
    width: 43,
    borderRadius: 35,
    backgroundColor: "#fff",
  },
  indicator: {
    position: "absolute",
    right: 0,
    bottom: 0,
    borderRadius: 7,
    height: 14,
    width: 14,
    backgroundColor: "#f7453fff",
    borderWidth: 1,
    borderColor: "#fff",
  },
  bottomControls: {
    position: "absolute",
    bottom: 0,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-evenly",
    marginBottom: 35,
  },

  btn: {
    alignItems: "center",
    justifyContent: "center",
    height: 50,
    width: 50,
    borderRadius: 35,
    backgroundColor: "#fff",
  },
});
