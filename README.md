# Scientech 2473A – Level Measuring Instrument Software

Industrial-grade Electron desktop application for the Scientech 2473A Arduino-based liquid level measurement system.

## Features
- **COM Port Selection** – Connect to any serial port at configurable baud rates
- **Live Animated Tank** – Real-time water level visualization with wave animation
- **Controls Panel** – Start / Stop / Pump / Solenoid valve commands sent to Arduino
- **Actuator Status LEDs** – Visual feedback for Pump, Solenoid, Indicator, Buzzer
- **Analog Inputs** – Live bar graphs for LEVEL, AI-1 through AI-4
- **Data Logging** – CSV export with timestamps, raw data, and level values
- **Log View Tab** – Scrolling real-time data table in app

## Prerequisites
- [Node.js](https://nodejs.org/) v18+ 
- [npm](https://www.npmjs.com/)

## Installation

```bash
# 1. Extract/clone this folder, then:
cd scientech-app

# 2. Install dependencies
npm install

# 3. Run in development
npm start
```

## Build (Windows Installer)

```bash
npm run build
# Output: dist/Scientech-2473A-Setup.exe
```

## Arduino Serial Protocol

**Arduino → PC** (every 500 ms):
```
MODE:MANUAL | RUN:1 | PUMP:0 | SOL:0 | LEVEL_V:2.45 | AI1_V:1.20 | AI2_V:0.00 | AI3_V:3.10 | AI4_V:0.80
```

**PC → Arduino** commands:
| Command    | Effect                    |
|------------|---------------------------|
| `START`    | Start system              |
| `STOP`     | Stop system + buzzer 5s   |
| `PUMP ON`  | Turn pump on              |
| `PUMP OFF` | Turn pump off             |
| `SOL ON`   | Open solenoid valve       |
| `SOL OFF`  | Close solenoid valve      |

## Project Structure
```
scientech-app/
├── main.js          – Electron main process (serial, logging, IPC)
├── preload.js       – Context bridge (secure API exposure)
├── src/
│   └── index.html   – Renderer (UI, canvas animation, data parsing)
├── package.json
└── README.md
```
