import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import St from 'gi://St';
import * as Main from 'resource:///org/gnome/shell/ui/main.js';

// Keep question text off shell command lines and the clipboard. Qylyn owns the
// configured connection, authentication, conversation creation and app windows.
export class QylynBar {
    constructor(iconFile) {
        this._disposed = false;
        this._busy = false;
        const row = new St.BoxLayout({style: 'spacing: 10px;', x_expand: true,
            y_align: Clutter.ActorAlign.CENTER});
        const launcher = new St.Button({can_focus: true, reactive: true,
            accessible_name: 'Open Qylyn app',
            child: new St.Icon({gicon: new Gio.FileIcon({file: iconFile}), icon_size: 28})});
        launcher.connect('clicked', () => this._launch(''));
        this._entry = new St.Entry({hint_text: 'Ask Qylyn…', can_focus: true,
            x_expand: true, y_align: Clutter.ActorAlign.CENTER,
            style: 'font-size: 22px; padding: 4px 8px; border-radius: 8px;',
            accessible_name: 'Ask Qylyn'});
        this._entry.clutter_text.set_single_line_mode(true);
        this._entry.clutter_text.connect('activate', () => this._submit());
        this._entry.clutter_text.connect('key-press-event', (_actor, event) => {
            if (event.get_key_symbol() === Clutter.KEY_Escape) {
                global.stage.set_key_focus(null);
                return Clutter.EVENT_STOP;
            }
            return Clutter.EVENT_PROPAGATE;
        });
        this._send = new St.Button({can_focus: true, reactive: true,
            accessible_name: 'Send question to Qylyn app',
            child: new St.Icon({icon_name: 'go-up-symbolic', icon_size: 24}),
            style: 'padding: 4px 8px; border-radius: 8px;'});
        this._send.connect('clicked', () => this._submit());
        row.add_child(launcher);
        row.add_child(this._entry);
        row.add_child(this._send);
        this.actor = new St.Bin({name: 'mushroom-qylyn-bar',
            style_class: 'dash-background', reactive: true, child: row});
        Main.layoutManager.addChrome(this.actor, {affectsStruts: false, trackFullscreen: true});
    }

    _submit() {
        const question = this._entry.get_text().trim();
        if (question)
            this._launch(question);
    }

    _launch(question) {
        if (this._busy || this._disposed)
            return;
        if (new TextEncoder().encode(question).length > 16384) {
            Main.notify('Qylyn', 'This question is too long for the desktop bar. Open the app to enter it.');
            return;
        }
        const executable = GLib.find_program_in_path('qylyn-client');
        if (!executable) {
            Main.notify('Qylyn', 'Install and configure the Qylyn client to use the question bar.');
            return;
        }
        this._busy = true;
        this._entry.clutter_text.set_editable(false);
        this._send.reactive = false;
        this._entry.set_hint_text('Opening Qylyn…');
        const finish = error => {
            if (this._disposed)
                return;
            this._busy = false;
            this._entry.clutter_text.set_editable(true);
            this._send.reactive = true;
            this._entry.set_hint_text('Ask Qylyn…');
            if (error) {
                Main.notify('Qylyn', error);
            } else if (question && this._entry.get_text().trim() === question) {
                this._entry.set_text('');
            }
        };
        try {
            const process = Gio.Subprocess.new([executable, '--question-stdin'],
                Gio.SubprocessFlags.STDIN_PIPE | Gio.SubprocessFlags.STDOUT_SILENCE |
                Gio.SubprocessFlags.STDERR_PIPE);
            process.communicate_utf8_async(question, null, (source, result) => {
                try {
                    const [, , stderr] = source.communicate_utf8_finish(result);
                    if (source.get_successful()) {
                        finish(null);
                    } else if ((stderr ?? '').includes('unrecognized arguments')) {
                        finish('Update the Qylyn client to a version with desktop question support. Your text is still here.');
                    } else {
                        // Do not copy arbitrary process output (or question text)
                        // into desktop notifications.
                        finish('Could not open Qylyn. Check its connection or unlock your password store, then try again. Your text is still here.');
                    }
                } catch (_) {
                    finish('Could not open Qylyn. Your text is still here.');
                }
            });
        } catch (_) {
            finish('Could not start the Qylyn app. Your text is still here.');
        }
    }

    place({left, right, y, height, scale, style}) {
        const width = right - left;
        this.actor.visible = width >= 220 * scale;
        if (!this.actor.visible)
            return;
        this.actor.set_style(style);
        this.actor.set_pivot_point(0, 0);
        this.actor.set_scale(scale, scale);
        this.actor.set_position(left, y);
        this.actor.set_size(Math.floor(width / scale), height);
    }

    destroy() {
        this._disposed = true;
        Main.layoutManager.removeChrome(this.actor);
        this.actor.destroy();
    }
}
