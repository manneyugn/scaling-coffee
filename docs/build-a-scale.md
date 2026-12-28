# Build a pour-over scale

This is [CaffePeso](https://github.com/bitbarista/CaffePeso), an open-source ESP32 scale, with a bigger sensor so it can hold a server, a dripper and the water. The firmware is unchanged. Based on version 2.4.3.

Nobody has tested this exact combination yet. The firmware has a setting for a 3 kg sensor, and the app reads its Bluetooth format, but you will be the first to put them together. Test it on a breadboard before you build a case.

## What changes from the original

| | CaffePeso | This build | Why |
|---|---|---|---|
| Sensor | 500 g mini | **3 kg bar load cell** | A server, dripper, coffee and 300 g of water can pass 500 g |
| Top | Small, for an espresso cup | About 13 × 13 cm | Room for a server |
| Case | 3D-printed files | Your own | The printed case is made for the smaller sensor |
| Power | Battery | USB cable or power bank | Simpler, and no loose lithium battery near water |

## Parts

| Qty | Part | Notes |
|---|---|---|
| 1 | ESP32-S3 SuperMini | The XIAO ESP32S3 also works. A plain ESP32 or ESP32-C3 won't |
| 1 | 3 kg bar load cell | Straight aluminium bar, 4 wires |
| 1 | HX711 amplifier board | |
| 1 | 0.91" OLED display, SSD1306, 128×32, I²C | |
| 2 | TTP223B touch buttons | Tare and timer |
| 1 | Breadboard and jumper wires | For testing |
| 2 | Stiff plates, about 13 × 13 cm | Acrylic or plywood, at least 4 mm thick |
| | Screws and spacers to fit your load cell | Check its holes: M4 and M5 are common |
| 4 | Rubber feet | |
| 1 | USB-C cable that carries data | Charge-only cables can't install the firmware |

You also need a soldering iron, and something you know the exact weight of, ideally 200 to 500 g.

## Wiring

Unplug the USB cable before you change any wire.

| Part | Pin | ESP32-S3 |
|---|---|---|
| HX711 | VCC | 3.3V |
| | GND | GND |
| | DT | GPIO 5 |
| | SCK | GPIO 6 |
| Display | VCC | 3.3V |
| | GND | GND |
| | SDA | GPIO 8 |
| | SCL | GPIO 9 |
| Tare button | VCC, GND | 3.3V, GND |
| | SIG | GPIO 4 |
| Timer button | VCC, GND | 3.3V, GND |
| | SIG | GPIO 3 |
| No battery | | **Connect GPIO 7 to GND** |

GPIO 7 measures the battery. Left unconnected it can pick up a stray voltage, and the scale may think its battery is flat and go to sleep.

Load cell to HX711, usually: red to E+, black to E−, white to A−, green to A+. Colours vary, so check the seller's page.

If you add a battery later, use a protected cell on the board's battery pads, never on the 3.3V pin, and follow CaffePeso's guide for GPIO 7.

## Build it in this order

1. **Wire it on the breadboard.** Leave the load cell loose for now.
2. **Install the firmware.** Open the [CaffePeso flash page](https://bitbarista.github.io/CaffePeso/flash.html) in Chrome, plug in the board, choose **Install Firmware** and pick your board.
3. **Join its Wi-Fi.** Connect to the network named CaffePeso and open `http://192.168.4.1`. Add your home Wi-Fi in Settings.
4. **Mount the load cell.** Screw one end to the bottom plate and the other end to the top plate, with a spacer at each end. The middle must hang free and nothing else may touch the top plate. Follow the arrow on the bar: it points the way the weight pushes.
5. **Calibrate.** On the Calibration page, tare with the plate empty, put on your known weight, enter it and press **Calibrate**. Check it with a second weight.
6. **Change one setting.** Turn **Cup Weight Auto Re-arm** off. It is on by default and can zero the scale when it recognises a cup. Leave **Auto-Tare** off.
7. **Finish the case.** Raise the electronics off the bottom, and put the board and HX711 to one side of the load cell, away from drips.

## Connect it to Scaling Coffee

1. Open the app in Chrome on Android or a computer. On iPhone, use the Bluefy browser. The page must be on `https` or `localhost`.
2. Open a recipe, tap **Brew this**, then the scale icon.
3. Choose **Connect by Bluetooth** and pick **WeighMyBru**. That is the name the firmware uses.
4. Put on the server, dripper and coffee, and any ice. Tap **Zero and start on first drops**, then pour.

Only one app can use the scale at a time. If it isn't in the list, close other coffee apps and wake it with a touch button. It sleeps after 10 minutes without use.

## If something is off

| What you see | Try |
|---|---|
| Weight goes down when you press | Swap the white and green wires, then calibrate again |
| Stuck at 0 | Check HX711 power, then GPIO 5 and 6 |
| Weight drifts | Let it warm up for a few minutes, check the screws, keep it away from kettle steam |
| Different weight at the edges | Something is touching the top plate, or the plates bend |
| Goes to sleep by itself | Check that GPIO 7 is connected to GND |
| Not in the Bluetooth list | Disconnect other apps. Use Chrome, not Safari |

## Licence

CaffePeso is a fork of WeighMyBru² and is shared under CC BY-NC-SA 4.0: fine for your own scale, not for selling. This app contains none of its code. It only reads the format the scale sends.
