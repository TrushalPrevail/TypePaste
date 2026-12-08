# TypePaste

TypePaste makes clipboard text appear one character at a time with varied timing and short pauses at punctuation and line breaks. Use it in an editable text file or inside a Jupyter notebook code or Markdown cell in edit mode.

- Press **Ctrl+Alt+V** on Windows or Linux, or **⌘+Option+V** on macOS. You can also run **TypePaste: Paste as Human Typing** from the Command Palette.
- Press **Esc** or click **TypePaste** in the status bar to stop. The text already inserted stays in the editor. Use Undo to remove it.
- Enable `typepaste.useForNormalPaste` in VS Code settings to animate **Ctrl+V** or **⌘+V** in editable text editors. **TypePaste: Paste Normally** runs VS Code's built-in paste for rich content and ordinary paste.

Adjust `typepaste.charactersPerSecond`, `typepaste.timingVariation`, and `typepaste.instantPasteThreshold` in Settings. Text longer than 1,200 characters pastes instantly by default. Set the threshold to 0 to always animate.

## Development

Open this folder in VS Code and press **F5** to launch an Extension Development Host. There are no runtime dependencies or build steps. Run `npm run check` for a syntax check or select **Test TypePaste** in Run and Debug to run the integration tests in a separate VS Code profile. The tests briefly use the system clipboard.

To package a local install, run `npx --yes @vscode/vsce package --allow-missing-repository --skip-license`. In VS Code, run **Extensions: Install from VSIX...** and select the generated file.
