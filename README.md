# @andao007/opencode-wide-timeline

An OpenCode Desktop plugin that sets a **custom, window-adaptive width** for the session column, past the 1000px cap of the built-in **Wide** setting.

On large screens the built-in options stop at 1000px and leave wide empty margins. This plugin lets you type the width you want; it shrinks automatically when the window or an open side panel leaves less room.

| Built-in options | This plugin |
|---|---|
| Focused 488px / Comfortable 744px / Wide 1000px | Any value from 800 to 4000px |
| Fixed | Follows the window and side panel |
| No custom value | Changed in Settings, applied immediately |

中文说明：[README.zh-CN.md](README.zh-CN.md)

> **Status:** works on OpenCode Desktop 2.4.x–2.5.x. OpenCode Desktop 2.6.0+ replaced the GUI plugin runtime and no longer loads this plugin's interface. See [Compatibility](#compatibility).

## Install

```sh
opencode plugin add @andao007/opencode-wide-timeline
```

Or add it to `opencode.json(c)` yourself:

```json
{
  "plugins": ["@andao007/opencode-wide-timeline"]
}
```

Then fully quit and reopen OpenCode Desktop, including the tray icon. No `npm install` or build step is needed: the GUI bundle ships in the package.

## Usage

Open **Settings → Preferences → General** and set **Max session width**.

| Item | Behavior |
|---|---|
| Default | 1600 px |
| Range | 800–4000 px |
| Apply | Immediately on a valid value, no restart |
| Persist | Stored per machine, survives restarts |
| Invalid input | Rejected; reverts to the last valid value on Enter or blur |

The field turns red when the value is not acceptable (units, decimals, negatives, out of range).

While the plugin is enabled, the built-in **Timeline width** options (Focused / Comfortable / Wide) no longer apply, because the same CSS variable is overridden.

## How it works

The plugin overrides one CSS variable:

```css
--container-session: min(<your value>, 100%, max(560px, calc(100% - 96px)))
```

Wide windows use your value; narrow windows and open side panels shrink it, and it never overflows. The plugin changes no OpenCode configuration files and stores only its own setting.

## Compatibility

| OpenCode Desktop | Status |
|---|---|
| 2.4.x – 2.5.x | ✅ Works (tested on 2.4.3) |
| 2.6.0 and later | ❌ GUI no longer loads |

OpenCode Desktop 2.6.0 replaced Electron with Rune and moved GUI plugins to Psychoscript (`plugin.toml` + plain JavaScript). The legacy `.cjs` GUI bundle this plugin ships is rejected (`legacy Electron .cjs GUI bundle is no longer supported`), so the settings row and the width override do not load. The server entry still loads, but it has no visible effect.

A native custom width is being discussed in [anomalyco/opencode#53382](https://github.com/anomalyco/opencode/issues/53382); this plugin will be revisited as 2.x once that lands or a plugin hook for it exists.

The TUI is unaffected, because terminal width comes from the terminal. The web app does not load GUI plugins.

The plugin works on the experimental Electron-era GUI plugin API and on an internal CSS variable; if it stops loading, the interface falls back to the built-in width.

## Uninstall

```sh
opencode plugin remove @andao007/opencode-wide-timeline
```

The plugin keeps no settings outside its own store, so nothing else needs cleaning up.

## Development

```sh
npm install
npm run build      # writes dist/gui-experimental.cjs
npm test           # 10 cases, node --test
npm run typecheck  # tsc --noEmit
```

A rebuild reloads the plugin in every open window.

## License

[MIT](LICENSE)
