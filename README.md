# CampusWave

<img width="1920" height="972" alt="campuswave" src="https://github.com/user-attachments/assets/b76b25ed-1f20-4ae8-8d34-3632cf54133a" />

A browser-based 3D tool for planning wireless coverage on a campus. Place virtual Wi-Fi, LoRaWAN and cellular equipment, see the signal as a heatmap, and compare layouts before buying any hardware.

## Contents

- [Features](#features)
- [Layout of the page](#layout-of-the-page)
- [Controls](#controls)
- [Compare and validate](#compare-and-validate)
- [How the signal is calculated](#how-the-signal-is-calculated)
- [Limitations](#limitations)
- [About this project](#about-this-project)

## Features

- 3D campus with buildings you can add, move and remove
- Three technologies: Wi-Fi, LoRaWAN and cellular
- Coverage heatmap and signal rays coloured by strength
- Two layouts (A and B) to compare
- Field validation against measured signal (RSSI)

## Layout of the page

The map fills the whole window, like a CAD viewer. Everything else floats on top of it.

- **Top bar:** technology, layout A or B, 3D or plan view, and buttons for Compare, Validate and the side panel.
- **Left rail:** the tools (select, place, build, erase).
- **Right panel:** equipment list, test points and display options.
- **Bottom bar:** cursor position and signal, key numbers and the colour legend.

## Controls

**Map**
- Drag empty ground to rotate (pan in plan view), scroll to zoom, or use the + / - / reset buttons.
- Heatmap: yellow and green are strong signal, blue and purple are weak, red stripes are no signal.
- Rays: lines from the selected equipment that bounce off buildings.
- Test points: small squares showing the signal in dBm. Green is OK, yellow is weak, red is none.

**Tools**
- **Select:** drag equipment or buildings.
- **Place:** click the map to add equipment (up to 8 per layout).
- **Build:** drag on the ground to add a building.
- **Erase:** click equipment or a building to remove it.

**Side panel**
- **Power slider:** change the transmit power of the selected equipment.
- **Suggest spot:** finds the best place to add the next unit.
- **Display:** toggle heatmap, rays and see-through buildings, set heatmap opacity and new building height.
- **Reset demo:** restore the starting campus and layouts.

## Compare and validate

Both open as a sheet at the bottom of the page.

- **Compare:** heatmaps of Layout A and B side by side, with a table of coverage, weak area, dead zone, average signal, test points OK and cost. The better value is highlighted. You can copy A to B or swap them.
- **Validate:** compares simulated and measured signal at each test point. Type in your own measured values to get the error, MAE, RMSE, bias, share within ±6 dB, correlation and a scatter chart. The measured values included are example data.

## How the signal is calculated

1. Signal drops as distance from the equipment increases.
2. Each building in the way removes some signal. Taller buildings block more.
3. Each technology has its own settings (power, antenna gain, thresholds).
4. At each spot, the strongest equipment sets the signal.

| Technology | Model | Equipment |
|---|---|---|
| Wi-Fi | Wi-Fi 6, 2.4 GHz | Access point |
| LoRaWAN | AS923 band | Gateway |
| Cellular | LTE, 1800 MHz | Base station |


## Limitations

- The model is simple and not calibrated to real measurements. Do not use it for real network design.
- The campus is a made-up sample. A full version would import a real 3D campus model.
- Equipment prices are examples.
- 5G mmWave simulation is not included.

## About this project

This project was written with AI help, using Claude Sonnet 5.5 (model ID `claude-sonnet-5-5`) from Anthropic. It is made for **demo purposes only**. There is no guarantee of extra features, long-term maintainability, accuracy or support. It is not meant for real network planning or production use.
