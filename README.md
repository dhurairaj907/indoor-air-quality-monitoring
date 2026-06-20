# Indoor Air Quality Monitoring System

## Introduction

I built this project to monitor indoor environmental conditions and display them through a web-based dashboard. Many indoor environments suffer from poor air circulation and air pollution that often go unnoticed. The goal of this project was to collect environmental data using sensors, store the readings in Firebase, and visualize the information through a React application.

The system continuously measures air quality, temperature, and humidity and provides a simple status indication that helps users understand the current indoor conditions.

---

## Why I Built This Project

While exploring IoT and web development, I wanted to create a project that combined hardware and software into a single solution. Instead of displaying sensor readings only on the Arduino Serial Monitor, I wanted the data to be accessible through a modern dashboard that could be viewed from anywhere.

This project allowed me to learn:

* Sensor integration with Arduino
* Firebase database operations
* Real-time data synchronization
* React frontend development
* IoT system architecture

---

## Hardware Components Used

| Component    | Purpose                              |
| ------------ | ------------------------------------ |
| Arduino Uno  | Main microcontroller                 |
| MQ135 Sensor | Air quality measurement              |
| DHT11 Sensor | Temperature and humidity measurement |
| Jumper Wires | Circuit connections                  |
| Breadboard   | Prototyping                          |
| USB Cable    | Arduino programming and power        |

---

## Software Technologies

* React.js
* Firebase Realtime Database
* Arduino IDE
* JavaScript
* HTML
* CSS
* Git & GitHub

---

## System Workflow

1. The MQ135 sensor detects gases and air quality levels.
2. The DHT11 sensor measures temperature and humidity.
3. Arduino Uno reads the sensor values.
4. The collected readings are sent to Firebase.
5. The React application fetches the latest values from Firebase.
6. The dashboard updates automatically and displays the current environmental conditions.

---

## Parameters Monitored

### Air Quality Index (AQI)

The MQ135 sensor is used to estimate indoor air quality. Based on sensor values, the system categorizes air quality into different levels.

### Temperature

Temperature readings are collected using the DHT11 sensor and displayed in degrees Celsius.

### Humidity

Relative humidity levels are measured and shown on the dashboard.

### Environmental Status

Based on the collected readings, the dashboard displays a status such as:

* Good
* Moderate
* Poor

This allows users to quickly understand the current indoor conditions without interpreting raw sensor values.

---

## Dashboard Features

* Real-time sensor monitoring
* Firebase integration
* Responsive user interface
* Air quality status indication
* Temperature monitoring
* Humidity monitoring
* Clean and easy-to-read dashboard

---

## Project Structure

```text
indoor-air-quality-monitoring
│
├── public
│
├── src
│   ├── components
│   ├── pages
│   ├── firebase
│   └── App.js
│
├── arduino
│   └── indoor_air_quality.ino
│
├── screenshots
│
├── package.json
│
└── README.md
```

---

## Challenges Faced

One of the main challenges during development was integrating hardware-generated sensor data with a web application in a reliable way. Sensor values can fluctuate significantly, especially when using the MQ135 sensor, so proper handling and visualization of the readings was necessary.

Another challenge was ensuring that the dashboard reflected updated sensor values without requiring manual refreshes.

---

## What I Learned

Through this project, I gained practical experience in:

* Arduino programming
* Sensor calibration
* Firebase integration
* React application development
* Real-time data visualization
* IoT system design

This project helped me understand how embedded systems and web technologies can work together to create useful real-world applications.

---

## Future Improvements

Planned enhancements include:

* Historical data visualization using charts
* Air quality trend analysis
* Mobile application support
* Email and SMS alerts
* ESP32-based wireless deployment
* AI-based air quality prediction

---

## Screenshots

### Dashboard

(Add dashboard screenshot here)

### Live Sensor Readings

(Add sensor monitoring screenshot here)

### Air Quality Status

(Add status screen screenshot here)

---

## Author

Dhurairaj A S
IoT and Web Development Project
