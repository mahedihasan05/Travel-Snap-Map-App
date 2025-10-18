import React, { useEffect, useState, useRef } from "react";
import { View, Text, Button, Image, Modal, TouchableOpacity, Alert, StyleSheet } from "react-native";
import MapView, { Marker } from "react-native-maps";
import * as Location from "expo-location";
import * as ImagePicker from "expo-image-picker";

export default function App() {
  const [location, setLocation] = useState(null);
  const [photoMarkers, setPhotoMarkers] = useState([]);
  const [selectedPhoto, setSelectedPhoto] = useState(null);
  const mapRef = useRef(null);

  // Get current location
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission required", "Location permission is needed!");
        return;
      }
      const current = await Location.getCurrentPositionAsync({});
      setLocation(current.coords);
    })();
  }, []);

  // Ask for camera + gallery permissions
  const requestMediaPermissions = async () => {
    const cameraPerm = await ImagePicker.requestCameraPermissionsAsync();
    const galleryPerm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    return cameraPerm.status === "granted" && galleryPerm.status === "granted";
  };

  // Add a photo marker
  const addPhotoMarker = async () => {
    if (!location) {
      Alert.alert("Wait", "Location not yet available!");
      return;
    }

    const granted = await requestMediaPermissions();
    if (!granted) {
      Alert.alert("Permission denied", "Camera or gallery permission not granted!");
      return;
    }

    Alert.alert("Add Photo", "Choose an option", [
      {
        text: "Camera",
        onPress: async () => {
          const result = await ImagePicker.launchCameraAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 1,
          });
          if (!result.canceled) addMarker(result.assets[0].uri);
        },
      },
      {
        text: "Gallery",
        onPress: async () => {
          const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            quality: 1,
          });
          if (!result.canceled) addMarker(result.assets[0].uri);
        },
      },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  // Add marker at current location (with small offset to avoid stacking)
  const addMarker = async (uri) => {
    const current = await Location.getCurrentPositionAsync({});
    const coords = current.coords;

    const offset = 0.0003 * (Math.random() - 0.5);
    const newMarker = {
      id: Date.now().toString(),
      latitude: coords.latitude + offset,
      longitude: coords.longitude + offset,
      uri,
    };

    setPhotoMarkers((prev) => [...prev, newMarker]);

    // Focus map on the new marker
    mapRef.current?.animateToRegion(
      {
        latitude: newMarker.latitude,
        longitude: newMarker.longitude,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      },
      400
    );
  };

  if (!location) {
    return (
      <View style={styles.center}>
        <Text>Fetching location...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <MapView
        ref={mapRef}
        style={{ flex: 1 }}
        initialRegion={{
          latitude: location.latitude,
          longitude: location.longitude,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
        showsUserLocation={true}
      >
        {photoMarkers.map((marker) => (
          <Marker
            key={marker.id}
            coordinate={{
              latitude: marker.latitude,
              longitude: marker.longitude,
            }}
            onPress={() => setSelectedPhoto(marker.uri)}
          />
        ))}
      </MapView>

      <View style={styles.addButton}>
        <Button title="Add Photo" onPress={addPhotoMarker} />
      </View>

      {/* Photo preview modal */}
      <Modal visible={!!selectedPhoto} transparent animationType="fade">
        <View style={styles.modal}>
          <Image source={{ uri: selectedPhoto }} style={styles.modalImage} />
          <TouchableOpacity onPress={() => setSelectedPhoto(null)} style={styles.closeBtn}>
            <Text style={{ color: "white", fontSize: 16 }}>Close</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  addButton: {
    position: "absolute",
    bottom: 30,
    alignSelf: "center",
    backgroundColor: "white",
    borderRadius: 8,
    overflow: "hidden",
  },
  modal: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalImage: { width: 300, height: 300, borderRadius: 10 },
  closeBtn: { marginTop: 20 },
});
