# TypePaste

TypePaste animates clipboard text in VS Code with varied typing speed, short pauses, and optional typos that it backspaces and corrects. Use it for live demos, walkthroughs, or recordings where viewers need time to follow what appears on screen.

## Quick start

1. Copy some text and put the cursor in an editable text file or a Jupyter code or Markdown cell in edit mode.
2. Press **Ctrl+Alt+V** on Windows or Linux, or **Cmd+Option+V** on macOS. You can also run **TypePaste: Paste as Human Typing** from the Command Palette.
3. Press **Esc** or click **TypePaste** in the status bar to stop. The text inserted so far stays in the editor. A single Undo normally removes the animated paste.

If the shortcut conflicts with another extension or your keyboard layout, run the command from the Command Palette or rebind it in **Keyboard Shortcuts**.

## Using Ctrl+V for animated paste

By default, **Ctrl+V** and **Cmd+V** use VS Code's built-in paste. Enable **TypePaste: Use For Normal Paste** to make that shortcut animate text in editable editors.

With this option enabled, routine pastes take longer. TypePaste inserts clipboard text directly, so VS Code's normal paste providers, rich content handling, and paste-specific formatting can be skipped when the clipboard contains text. That also applies when TypePaste inserts a large clipboard instantly. For images, rich content, or a fast native paste, use **TypePaste: Paste Normally** from the Command Palette. Leave the option off if you want both behaviors available through their own shortcuts.

## Settings

Run **TypePaste: Open Settings** from the Command Palette, or open VS Code Settings and search for `typepaste`.

| Setting | Default | What it controls |
| --- | --- | --- |
| `typepaste.useForNormalPaste` | Off | Use TypePaste for Ctrl+V or Cmd+V in editable editors. |
| `typepaste.charactersPerSecond` | 20 | Base typing speed before variation and pauses. |
| `typepaste.timingVariation` | 0.45 | Variation in typing speed and regular pauses at whitespace and punctuation. |
| `typepaste.typoRate` | 3% | Chance of a nearby-key typo on an eligible English letter. Set to 0 to disable corrections. |
| `typepaste.hesitationRate` | 12% | Chance of an extra 200–650 ms pause after whitespace. Set to 0 to disable hesitations. |
| `typepaste.instantPasteThreshold` | 1,200 | Clipboard text longer than this threshold is inserted at once. Set to 0 to always animate. |

## Compatibility and limitations

- Requires desktop VS Code 1.90 or newer. TypePaste works in editable text files and in the text editor inside a notebook cell. Terminals, notebook outputs, read-only editors, and web-only VS Code are outside its scope.
- The animation makes real document edits. Language tools and autosave can see partial text, including a typo before correction. Let the paste finish before saving or running code when intermediate text matters. Use **Esc** to stop before switching tabs or making an unrelated edit.
- Completed pastes preserve the clipboard's text and indentation, with line endings normalized to the target document. TypePaste uses editor edits to create the effect, so tools that listen for physical keystrokes may behave differently.

## Privacy and support

TypePaste reads clipboard text when you invoke its paste command. The extension makes no network requests, sends no telemetry, and keeps no clipboard history.

Report bugs or request features in [GitHub Issues](https://github.com/TrushalPrevail/TypePaste/issues). Include your VS Code version, operating system, editor type, and steps to reproduce. Use sample text you are comfortable sharing.


