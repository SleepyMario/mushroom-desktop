import GLib from 'gi://GLib';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';
import {QylynBar} from './qylynBar.js';

export default class QylynInput extends Extension {
    enable() {
        this._bar = new QylynBar(this.dir.get_child('qylyn.svg'));
        this._bar.actor.hide();
        this._sync();
        this._timer = GLib.timeout_add(GLib.PRIORITY_DEFAULT, 500, () => {
            this._sync();
            return GLib.SOURCE_CONTINUE;
        });
    }

    _sync() {
        const panel = Main.extensionManager.lookup('right-half-panel@local')?.stateObj;
        const weather = panel?._weatherTile;
        const dock = panel?._findDockBackground?.();
        const monitor = Main.layoutManager.primaryMonitor;
        if (!weather?.get_stage() || !dock?.get_stage() || !monitor ||
            global.display.get_monitor_in_fullscreen(monitor.index)) {
            this._bar.actor.hide();
            return;
        }
        const [weatherX, y] = weather.get_transformed_position();
        const [weatherWidth, height] = weather.get_transformed_size();
        const [dockX] = dock.get_transformed_position();
        const [scale] = weather.get_scale();
        if (!(height > 0 && scale > 0)) {
            this._bar.actor.hide();
            return;
        }
        const gap = Math.round(12 * scale);
        this._bar.place({left: weatherX + weatherWidth + gap, right: dockX - gap,
            y, height: height / scale, scale, style: weather.get_style()});
    }

    disable() {
        if (this._timer)
            GLib.source_remove(this._timer);
        this._timer = 0;
        this._bar?.destroy();
        this._bar = null;
    }
}
