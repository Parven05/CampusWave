# RF Coverage Planner

A browser-based 3D tool for planning wireless coverage on a campus. Place virtual Wi-Fi, LoRaWAN and cellular equipment, see the signal as a heatmap, and compare layouts before buying any hardware.

Built as a single web page with [p5.js](https://p5js.org/). Nothing to install: open the page in a browser.

## Contents

- [Features](#features)
- [Simulator](#simulator)
- [Compare layouts](#compare-layouts)
- [Field validation](#field-validation)
- [Business case](#business-case)
- [Project](#project)
- [How the signal is calculated](#how-the-signal-is-calculated)
- [Limitations](#limitations)

## Features

- 3D campus with buildings and obstacles you can add, move and remove
- Three technologies: Wi-Fi, LoRaWAN and cellular
- Coverage heatmap and signal rays coloured by strength
- Two layouts (A and B) to compare
- Field validation against measured signal (RSSI)
- 5-year business case calculator

The technology buttons at the top (Wi-Fi, LoRaWAN, Cellular) apply to every tab.

## Simulator

The main page. It shows a sample campus with 9 buildings.

**On the map**
- **Heatmap:** yellow and green are strong signal, blue and purple are weak, red stripes are no signal.
- **Rays:** lines from the selected equipment. They bounce off buildings.
- **Test points:** small squares (a classroom, a water tank sensor) showing the signal in dBm. Green is OK, yellow is weak, red is none.
- **Numbers under the map:** coverage, dead zone, average signal, test points OK, hardware cost.

**Tools**
- **Select / move:** drag equipment or buildings. Drag empty ground to rotate.
- **Place:** click the map to add equipment (up to 8 per layout).
- **Draw building:** drag on the ground to add an obstacle.
- **Erase:** click equipment or a building to remove it.

**Other controls**
- **Layout A / B:** switch between two equipment layouts.
- **3D / Plan:** perspective view or top-down view.
- **Power slider:** change the transmit power of the selected equipment.
- **Suggest spot:** finds the best place to add the next unit.
- **Display options:** toggle heatmap, rays and see-through buildings.
- **Reset demo:** restore the starting campus and layouts.

## Compare layouts

Shows the heatmaps of Layout A and Layout B side by side, with a table of coverage, weak area, dead zone, average signal, test points OK and cost. The better value is highlighted, and a short sentence says which layout wins. You can copy A to B or swap them.

## Field validation

Compares simulated signal with measured signal at each test point. You type in the measured values, and the page shows the error, MAE, RMSE, bias, percentage within ±6 dB, correlation and a scatter chart.

The measured values included are example data. Replace them with real readings.

## Business case

A 5-year financial calculator for the tool as a subscription (SaaS) product. Change the sliders (price, customers, growth, costs) to get NPV, payback period, IRR, 5-year return and a yearly cash-flow table and chart. It also compares the subscription fee with the cost of on-site surveys.

All starting numbers are example assumptions.

## Project

A short summary of the project: problem, solution, objectives, scope, target users and expected outcomes.

## How the signal is calculated

A simple model:

1. Signal drops as distance from the equipment increases.
2. Each building in the way removes some signal. Taller buildings block more.
3. Each technology has its own settings (frequency, power, antenna gain, sensitivity).
4. At each spot, the strongest equipment sets the signal.

| Technology | Model | Equipment |
|---|---|---|
| Wi-Fi | Wi-Fi 6, 2.4 GHz | Access point |
| LoRaWAN | AS923 band | Gateway |
| Cellular | LTE, 1800 MHz | Base station |

## Limitations

- The model is simple and not calibrated to real measurements. Do not use it for real network design.
- The campus is a made-up sample. A full version would import a real 3D campus model.
- Equipment prices and business figures are examples.
- 5G mmWave simulation is not included.
