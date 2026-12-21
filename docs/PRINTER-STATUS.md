# Brother printer status

The optional `printer-status@mushroom-desktop` extension places a separate block below the system monitor. It matches the monitor width and aligns with the bottom controls. Twitch, Kick and YouTube shortcuts remain in place.

## Setup

1. Enable the Mushroom workspace dock and Bottom Left Status Panel.
2. Install the Python helper dependency in a virtual environment. The Brother DCP-T535DW was tested with version 7.0.0.

   ```sh
   python3 -m venv ~/.local/share/brother-status-venv
   ~/.local/share/brother-status-venv/bin/python -m pip install 'brother==7.0.0'
   ```

3. Merge the following object into `~/.config/mushroom-desktop/config.json`, replacing the example hostname with the printer's hostname or IPv4 address. Leave other settings intact. To use a different interpreter, set `printerStatus.python` to its absolute path.

   ```json
   {
     "printerStatus": {
       "host": "printer.example"
     }
   }
   ```

4. Once GNOME has discovered the extension, run `gnome-extensions enable printer-status@mushroom-desktop`. If it was just installed and is missing from the list, log out and back in first.

The helper reads printer status and black, cyan, magenta and yellow ink estimates every 30 seconds. It has a 12-second query timeout. The percentages come from the printer firmware. Dashes indicate missing readings. An empty host disables queries.

Clicking the block refreshes the readings and opens the printer's HTTPS management page in Firefox. To stop polling and remove the block, run `gnome-extensions disable printer-status@mushroom-desktop`.

The extension declares GNOME Shell 46, 49 and 50 support. Live testing covered GNOME 50. The GNOME 51 compatibility work for the dock and panel does not extend to this widget yet.
