#include <Arduino.h>
#include <WiFi.h>
#include <DHT.h>
#include <Firebase_ESP_Client.h>
#include "addons/TokenHelper.h"
#include "addons/RTDBHelper.h"

#define WIFI_SSID        "Powerhouse"
#define WIFI_PASSWORD    "dhurai123"
#define FIREBASE_HOST    "airwatch-pro-738f2-default-rtdb.asia-southeast1.firebasedatabase.app"
#define FIREBASE_SECRET  "lUYCWpz4EQv2lxfxw1hlYfPp7FWSRmQSk99dKmKc"

#define MQ135_PIN  34
#define DHT_PIN    4
#define DHT_TYPE   DHT11
#define SEND_INTERVAL 5000

FirebaseData   fbdo;
FirebaseAuth   auth;
FirebaseConfig fbConfig;

DHT dht(DHT_PIN, DHT_TYPE);
unsigned long lastSend = 0;

void connectWiFi() {
  Serial.println("Connecting to WiFi...");
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  int tries = 0;
  while (WiFi.status() != WL_CONNECTED && tries < 30) {
    delay(500);
    Serial.print(".");
    tries++;
  }
  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("");
    Serial.println("WiFi Connected!");
    Serial.print("IP: ");
    Serial.println(WiFi.localIP());
  } else {
    Serial.println("WiFi Failed! Restarting...");
    delay(5000);
    ESP.restart();
  }
}

void setup() {
  Serial.begin(115200);
  delay(500);
  Serial.println("AirWatch Pro Starting...");

  dht.begin();
  analogReadResolution(12);
  analogSetAttenuation(ADC_11db);

  connectWiFi();

  fbConfig.database_url = FIREBASE_HOST;
  fbConfig.signer.tokens.legacy_token = FIREBASE_SECRET;

  Firebase.begin(&fbConfig, &auth);
  Firebase.reconnectWiFi(true);

  Serial.println("Firebase Ready!");
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) connectWiFi();
  if (millis() - lastSend < SEND_INTERVAL) return;
  lastSend = millis();

  int   mq135Raw    = analogRead(MQ135_PIN);
  float aqi         = (float)mq135Raw / 4095.0 * 500.0;
  int   co2ppm      = map(mq135Raw, 0, 4095, 400, 5000);
  float humidity    = dht.readHumidity();
  float temperature = dht.readTemperature();

  if (isnan(humidity) || isnan(temperature)) {
    Serial.println("DHT read failed!");
    return;
  }

  float heatIndex = dht.computeHeatIndex(temperature, humidity, false);

  Serial.print("Temp: "); Serial.print(temperature);
  Serial.print(" Hum: "); Serial.print(humidity);
  Serial.print(" AQI: "); Serial.println(aqi);

  if (Firebase.ready()) {
    FirebaseJson data;
    data.set("mq135Raw",    mq135Raw);
    data.set("aqi",         aqi);
    data.set("co2ppm",      co2ppm);
    data.set("temperature", temperature);
    data.set("humidity",    humidity);
    data.set("heatIndex",   heatIndex);
    data.set("timestamp",   (int)(millis() / 1000));

    if (Firebase.RTDB.setJSON(&fbdo, "/airquality/latest", &data)) {
      Serial.println("Firebase Updated!");
    } else {
      Serial.print("Firebase Error: ");
      Serial.println(fbdo.errorReason());
    }
  } else {
    Serial.println("Firebase not ready...");
  }
}