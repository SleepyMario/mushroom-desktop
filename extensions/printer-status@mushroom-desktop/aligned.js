import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

export default class PrinterStatus extends Extension {
    enable() {
        this._active = true;
        this._check();
        this._timer = GLib.timeout_add_seconds(GLib.PRIORITY_DEFAULT, 2, () => {
            this._check();
            return GLib.SOURCE_CONTINUE;
        });
    }

    _config() {
        try {
            const [, bytes] = GLib.file_get_contents(GLib.build_filenamev([
                GLib.get_user_config_dir(), 'mushroom-desktop', 'config.json']));
            return JSON.parse(new TextDecoder().decode(bytes)).printerStatus ?? {};
        } catch (_) { return {}; }
    }

    _check() {
        const panel = Main.extensionManager.lookup('right-half-panel@local')?.stateObj;
        const dock = Main.extensionManager.lookup('workspaces-to-dock-codex@local')?.stateObj?._dock;
        if (!panel?._platformTile || !dock?._systemInfo?.actor) return;
        if (this._dock !== dock) {
            this._detach();
            this._dock = dock;
            this._panel = panel;
            const config = this._config();
            this._geometry = config.geometry || {width: 310, height: panel._platformTile.height || 72};
            this._heading = new St.Label({text: 'Printer · Checking…',
                style: 'font-size: 17px;', y_align: Clutter.ActorAlign.CENTER});
            const inkRow = new St.BoxLayout({style: 'spacing: 6px;'});
            this._labels = new Map();
            for (const [key, name, color] of [
                ['black', 'K', '#e4e4e4'], ['cyan', 'C', '#66d9ef'],
                ['magenta', 'M', '#f38ac8'], ['yellow', 'Y', '#f5df72']]) {
                const label = new St.Label({text: `${name} —`,
                    style: `font-size: 17px; font-weight: bold; color: ${color};`});
                inkRow.add_child(label);
                this._labels.set(key, {label, name});
            }
            const content = new St.BoxLayout({vertical: true,
                y_align: Clutter.ActorAlign.CENTER, style: 'spacing: 1px;'});
            content.add_child(this._heading);
            content.add_child(inkRow);
            this._button = new St.Button({child: content, can_focus: true,
                reactive: true, track_hover: true});
            this._button.connect('clicked', () => {
                this._refresh();
                const host = this._config().host;
                if (!host || !/^[a-zA-Z0-9.-]+$/.test(host)) return;
                try {
                    Gio.Subprocess.new(['firefox', '--new-tab', 'https://' + host + '/'],
                        Gio.SubprocessFlags.NONE);
                } catch (error) {
                    Main.notifyError('Could not open printer settings', error.message);
                }
            });
            this._tile = new St.Bin({name: 'mushroom-printer-sidebar',
                style_class: 'dash-background', child: this._button});
            panel._applyBrightClass(this._tile, 'sm-bright-bottom-status');
            Main.layoutManager.addChrome(this._tile, {affectsStruts: false, trackFullscreen: true});
            this._originalRelayout = dock._relayout;
            const owner = this;
            this._wrappedRelayout = function (...args) {
                owner._originalRelayout.apply(this, args);
                owner._placeSidebar();
            };
            dock._relayout = this._wrappedRelayout;
            this._lastPoll = 0;
        }
        this._dock._relayout();
        if (GLib.get_monotonic_time() - this._lastPoll >= 30 * 1000000)
            this._refresh();
    }

    _placeSidebar() {
        const monitor = Main.layoutManager.primaryMonitor;
        const system = this._dock?._systemInfo?.actor;
        if (!monitor || !system || !this._tile) return;
        const scale = Math.max(0.5, Math.min(1, monitor.width / 3840));
        this._tile.set_style(this._panel._tile.get_style());
        this._tile.set_pivot_point(0, 0);
        this._tile.set_scale(scale, scale);
        this._tile.set_size(system.width, this._geometry.height);
        const gap = Math.round(12 * scale);
        const height = this._geometry.height * scale;
        const [systemX] = system.get_transformed_position();
        const status = this._panel._tile;
        const [, statusY] = status.get_transformed_position();
        const [, statusHeight] = status.get_transformed_size();
        const bottom = statusHeight > 0 ? statusY + statusHeight : monitor.y + monitor.height - 8;
        const y = bottom - height;
        this._tile.set_position(systemX, y);
        const [, systemY] = system.get_transformed_position();
        system.set_height(Math.max(1, (y - gap - systemY) / scale));
    }

    _show(data) {
        const status = data?.status;
        const text = data?.errors?.length ? 'Needs attention' :
            status === 'sleep' ? 'Sleeping' : status === 'idle' ? 'Ready' :
            !status || status === 'unavailable' ? 'Unavailable' : String(status);
        this._heading.text = `Printer · ${text}`;
        const details = [];
        for (const [key, {label, name}] of this._labels) {
            const value = data?.ink?.[key];
            const valid = Number.isFinite(value) && value >= 0 && value <= 100;
            label.text = `${name} ${valid ? `${value}%` : '—'}`;
            details.push(`${key}: ${valid ? `${value}%` : 'unavailable'}`);
        }
        this._button.accessible_name = `${data?.model ?? 'Printer'}: ${text}. ${details.join(', ')}. Click to open printer settings in Firefox and refresh.`;
        this._dock?._relayout();
    }

    _refresh() {
        if (!this._active || !this._tile || this._process) return;
        this._lastPoll = GLib.get_monotonic_time();
        const config = this._config();
        if (!config.host) { this._show(null); return; }
        const python = config.python || GLib.build_filenamev([
            GLib.get_user_data_dir(), 'brother-status-venv', 'bin', 'python']);
        const tile = this._tile;
        try {
            const process = Gio.Subprocess.new([python, `${this.path}/status.py`, config.host],
                Gio.SubprocessFlags.STDOUT_PIPE | Gio.SubprocessFlags.STDERR_SILENCE);
            this._process = process;
            process.communicate_utf8_async(null, null, (source, result) => {
                if (this._process === process) this._process = null;
                if (!this._active || this._tile !== tile) return;
                try {
                    const [, output] = source.communicate_utf8_finish(result);
                    this._show(source.get_successful() ? JSON.parse(output) : null);
                } catch (_) { this._show(null); }
            });
        } catch (_) { this._process = null; this._show(null); }
    }

    _detach() {
        this._process?.force_exit();
        this._process = null;
        const dock = this._dock;
        if (dock && dock._relayout === this._wrappedRelayout)
            dock._relayout = this._originalRelayout;
        if (this._tile) {
            Main.layoutManager.removeChrome(this._tile);
            this._tile.destroy();
        }
        this._tile = null;
        this._dock = null;
        this._panel = null;
        this._labels = null;
        this._heading = null;
        this._button = null;
        dock?._relayout();
    }

    disable() {
        this._active = false;
        if (this._timer) GLib.source_remove(this._timer);
        this._timer = 0;
        this._detach();
    }
}

// Explicit one-time live migration from the previous widget; no Shell restart.
export function activate() {
    const entry = Main.extensionManager.lookup('printer-status@mushroom-desktop');
    if (!entry?.stateObj) throw new Error('Printer widget is not active');
    const old = entry.stateObj;
    old.disable();
    const replacement = new PrinterStatus({...entry.metadata, dir: entry.dir, path: entry.path});
    entry.stateObj = replacement;
    replacement.enable();
    return 'Separate printer block aligned with system monitor and bottom controls';
}
