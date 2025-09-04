import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import { StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";
import * as Location from "expo-location";

type MapType = "standard" | "satellite";

type Props = {
  location:
    | Location.LocationObject
    | { latitude: number; longitude: number }
    | null;
  mapType: MapType;
  users?: {
    socketId: string;
    userId?: string | null;
    latitude: number;
    longitude: number;
    fullName?: string;
    profileImage?: string;
  }[];
};

export type MapHandle = {
  centerToLocation: () => void;
};

const MAP_HTML = `<!doctype html>
<html>
<head>
<meta name="viewport" content="initial-scale=1.0, maximum-scale=1.0"/>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>
  html, body, #map { height:100%; margin:0; padding:0; }
  .leaflet-container { background: #fff; }
  .attribution { position: absolute; bottom: 6px; left: 6px; font-size: 11px; color:#333; background: rgba(255,255,255,0.85); padding:2px 6px; border-radius:4px; z-index:9999; }
  .user-marker { display: flex; align-items: center; justify-content: center; }
  .user-marker .img-wrap { width: 46px; height: 46px; border-radius: 23px; overflow: hidden; box-shadow: 0 1px 4px rgba(0,0,0,0.4); border: 2px solid white; }
  .user-marker img { width: 100%; height: 100%; object-fit: cover; display:block; }
  .user-popup { text-align:center; font-size:12px; }
  .user-popup img { width:60px; height:60px; border-radius:30px; display:block; margin:0 auto 6px; object-fit:cover; }
</style>
</head>
<body>
<div id="map"></div>
<div id="attr" class="attribution"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
(function () {
  const map = L.map('map', { zoomControl: false, attributionControl: false }).setView([0,0], 2);

  const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 });
  const esriSat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxZoom: 19 });

  let currentLayer = osm.addTo(map);
  document.getElementById('attr').innerText = '© OpenStreetMap contributors';

  let selfMarker = null;
  let markers = {}; // keyed by socketId (or fallback)

  function updateSelfMarker(lat, lng, center) {
    if (!selfMarker) {
      selfMarker = L.circleMarker([lat, lng], {
        radius: 8,
        color: '#ff3c3cff',
        weight: 2,
        fillColor: '#ff3c3cff',
        fillOpacity: 0.95
      }).addTo(map);
    } else {
      selfMarker.setLatLng([lat, lng]);
    }
    if (center) {
      map.setView([lat, lng], Math.max(map.getZoom(), 15));
    }
  }

  function createOrUpdateUserMarker(key, lat, lng, name, profileImage) {
    if (markers[key]) {
      markers[key].setLatLng([lat, lng]);
      return;
    }

    const safeImg = profileImage ? profileImage.replace(/"/g, '') : '';
    
    const displayLetter = (!profileImage && name) ? name[0].toUpperCase() : '';
    const html = '<div class="user-marker" style="transform: rotate(-45deg); width:46px; height:46px; background:#42ff52; display:flex; align-items:center; justify-content:center; border-radius: 100px 100px 100px 0; overflow:hidden; box-shadow:0 1px 4px rgba(0,0,0,0.4); padding:3px;">' +
      (profileImage 
        ? '<img src="' + safeImg + '" style="width:100%; height:100%; transform: rotate(45deg); border-radius:100px; object-fit:cover;" onerror="this.style.display=\\'none\\'"/>' 
        : '<span style="color:white; font-weight:bold; font-size:18px;">' + displayLetter + '</span>') + 
      '</div>';

    const icon = L.divIcon({
      className: '',
      html,
      iconSize: [46, 46],
      iconAnchor: [26, 62],
      popupAnchor: [0, -30],
    });

    const marker = L.marker([lat, lng], { icon }).addTo(map);
    const popupHtml = (profileImage ? '<img src="' + safeImg + '" onerror="this.style.display=\\'none\\'"/>' : '') + '<div>' + (name || 'User') + '</div>';
    marker.bindPopup('<div class="user-popup">' + popupHtml + '</div>');
    markers[key] = marker;
  }

  function setTile(type) {
    map.removeLayer(osm);
    map.removeLayer(esriSat);
    if (type === 'satellite') {
      currentLayer = esriSat.addTo(map);
      document.getElementById('attr').innerText = 'Tiles © Esri';
    } else {
      currentLayer = osm.addTo(map);
      document.getElementById('attr').innerText = '© OpenStreetMap contributors';
    }
  }

  function centerMarker() {
    if (selfMarker) {
      const latlng = selfMarker.getLatLng();
      map.setView([latlng.lat, latlng.lng], Math.max(map.getZoom(), 15));
    }
  }
  function updateUserMarkers(users) {
    const currentKeys = users.map(u => u.socketId || u.userId || (u.latitude + ',' + u.longitude));
    
    // Remove markers not in currentKeys
    Object.keys(markers).forEach(key => {
      if (!currentKeys.includes(key)) {
        map.removeLayer(markers[key]);
        delete markers[key];
      }
    });

    // Add or update existing users
    users.forEach(u => {
      const key = u.socketId || u.userId || (u.latitude + ',' + u.longitude);
      createOrUpdateUserMarker(key, u.latitude, u.longitude, u.fullName, u.profileImage);
    });
  }
  function handleMessage(event) {
    try {
      const raw = (typeof event.data === 'string') ? JSON.parse(event.data) : event.data;
      if (!raw || !raw.type) return;
      if (raw.type === 'update') {
        updateSelfMarker(raw.lat, raw.lng, !!raw.center);
      } else if (raw.type === 'setTile') {
        setTile(raw.mapType);
      } else if (raw.type === 'center') {
        centerMarker();
      } else if (raw.type === 'users') {
          updateUserMarkers(raw.users);
      }
    } catch (e) {
      // ignore
    }
  }

  document.addEventListener('message', handleMessage);
  window.addEventListener('message', handleMessage);

  function ready() {
    if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
      window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'ready' }));
    }
  }
  ready();
})();
</script>
</body>
</html>`;

const MapComponent = forwardRef<MapHandle, Props>(
  ({ location, mapType, users }, ref) => {
    const webRef = useRef<WebView | null>(null);
    const initialCenteredRef = useRef(false);

    // update own location
    useEffect(() => {
      if (!webRef.current || !location) return;

      let lat: number | null = null;
      let lng: number | null = null;

      if ("coords" in location && location.coords) {
        lat = location.coords.latitude;
        lng = location.coords.longitude;
      } else if ("latitude" in location && "longitude" in location) {
        lat = (location as any).latitude;
        lng = (location as any).longitude;
      }

      if (lat === null || lng === null) return;

      const centerNow = !initialCenteredRef.current;
      const payload = JSON.stringify({
        type: "update",
        lat,
        lng,
        center: centerNow,
      });
      try {
        webRef.current.postMessage(payload);
        if (centerNow) initialCenteredRef.current = true;
      } catch (e) {
        // ignore
      }
    }, [location]);

    // update map tile
    useEffect(() => {
      if (!webRef.current) return;
      const payload = JSON.stringify({ type: "setTile", mapType });
      try {
        webRef.current.postMessage(payload);
      } catch (e) {
        // ignore
      }
    }, [mapType]);

    // update other users
    useEffect(() => {
      if (!webRef.current || !users) return;
      const payload = JSON.stringify({ type: "users", users });
      try {
        webRef.current.postMessage(payload);
      } catch (e) {
        // ignore
      }
    }, [users]);

    useImperativeHandle(ref, () => ({
      centerToLocation: () => {
        try {
          webRef.current?.postMessage(JSON.stringify({ type: "center" }));
        } catch (e) {
          // ignore
        }
      },
    }));

    return (
      <View style={styles.container}>
        <WebView
          ref={webRef}
          originWhitelist={["*"]}
          source={{ html: MAP_HTML }}
          style={styles.web}
          javaScriptEnabled
          domStorageEnabled
          scalesPageToFit
          allowFileAccess
          allowUniversalAccessFromFileURLs
        />
      </View>
    );
  }
);

MapComponent.displayName = "MapComponent";
export default MapComponent;

const styles = StyleSheet.create({
  container: { flex: 1, overflow: "hidden" },
  web: { flex: 1, backgroundColor: "transparent" },
});
