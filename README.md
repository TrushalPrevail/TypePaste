# TypePaste

TypePaste makes clipboard text appear one character at a time with varied timing and short pauses at punctuation and line breaks. Use it in an editable text file or inside a Jupyter notebook code or Markdown cell in edit mode.

- Press **Ctrl+Alt+V** on Windows or Linux, or **⌘+Option+V** on macOS. You can also run **TypePaste: Paste as Human Typing** from the Command Palette.
- Press **Esc** or click **TypePaste** in the status bar to stop. The text already inserted stays in the editor. Use Undo to remove it.
- Enable `typepaste.useForNormalPaste` in VS Code settings to animate **Ctrl+V** or **⌘+V** in editable text editors. **TypePaste: Paste Normally** runs VS Code's built-in paste for rich content and ordinary paste.

Run **TypePaste: Open Settings** from the Command Palette in the window where TypePaste is available. You can also open Settings and search for `@ext:typepaste-local.typepaste`.

- **Characters Per Second** and **Timing Variation** control speed and rhythm.
- **Typo Rate** defaults to 3% per eligible letter. A nearby key is typed, briefly displayed, and backspaced before the intended letter appears.
- **Hesitation Rate** defaults to 12% after whitespace and adds a 200–650 ms pause. Set both rates to 0 to turn these effects off.
- **Instant Paste Threshold** defaults to 1,200 characters. Set it to 0 to always animate.

## Development

Open this folder in VS Code and press **F5** to launch an Extension Development Host with other installed extensions disabled for the session. There are no runtime dependencies or build steps. Run `npm run check` for a syntax check or select **Test TypePaste** in Run and Debug to run the integration tests in a separate VS Code profile. The tests briefly use the system clipboard.

To package a local install, run `npx --yes @vscode/vsce package --allow-missing-repository --skip-license`. In VS Code, run **Extensions: Install from VSIX...** and select the generated file.
